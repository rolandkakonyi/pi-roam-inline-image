import assert from "node:assert/strict";
import { cp, mkdtemp, rm, truncate, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { it, type TestContext } from "node:test";
import { BACKGROUND_CONTEXT as context, until } from "@earendil-works/pi-roam/v1";
import { ThisDevice } from "@earendil-works/pi-roam/v1/environments";
import { OneThing } from "@earendil-works/pi-roam/v1/server";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	DESKTOP,
	openPage,
	owner,
	TEST_MODEL_PROVIDER,
	testModelProvider,
	thingsStore,
} from "@earendil-works/pi-roam/v1/testing";

const pixel = Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==", "base64");
const grid = "[data-transcript-answer] [data-inline-images]";

async function openTranscript(t: TestContext, answer: (folder: string) => string) {
	const folder = await mkdtemp(join(tmpdir(), "inline-image-"));
	t.after(() => rm(folder, { recursive: true, force: true }));
	const plugin = join(folder, "plugin");
	for (const file of ["plugin.json", "plugin.ts", "web.tsx", "images.ts"])
		await cp(file, join(plugin, file));

	const page = await openPage({ plugins: [plugin, TEST_MODEL_PROVIDER], as: owner, viewport: DESKTOP }, context);
	t.after(() => page.close(context));
	const store = await thingsStore(page.server.host, context);
	const machine = await page.server.host.root(async (ctx) => {
		const device = await ctx.get(OneThing, { kind: ThisDevice.name });
		return until(device.thing, (id) => id !== "", ctx);
	}, context);
	const provider = await testModelProvider(page.server, {
		workspace: store.pi,
		by: page.as,
		script: [answer(folder)],
	}, context);
	const session = await store.makeWorkspace({
		kind: SessionWorkspace.name,
		workspace: store.pi,
		name: "Gallery",
		input: { model: { provider, model: "faux-1", thinking: "off" }, location: { kind: "folder", location: { machine, folder } } },
		by: { kind: "person", person: page.as.person },
	}, context);
	await page.open(`/w/${store.pi}/${session}?view=pi.transcript.session`);
	const { browser } = page;
	async function ask() {
		await browser.type("[data-message]", "Show me the pictures");
		await browser.enter();
		await browser.wait('document.querySelector("[data-transcript-quote]")');
	}
	return { folder, browser, ask, origin: page.origin };
}

it("opens local pictures in a dialog without leaving the transcript", async (t) => {
	const { folder, browser, ask } = await openTranscript(t, (dir) =>
		`![First](one%20image.gif) and \`${join(dir, "two.gif")}\`\n\n![Missing](gone.png) ![Broken](bad.png)`);
	await writeFile(join(folder, "one image.gif"), pixel);
	await writeFile(join(folder, "two.gif"), pixel);
	await writeFile(join(folder, "bad.png"), "not a picture");
	await ask();
	const viewer = "[data-inline-viewer]";
	await browser.wait(`document.querySelectorAll("${grid} img").length === 2`);
	assert.deepEqual(await browser.evaluate(`Array.from(document.querySelectorAll("${grid} img"), im => im.alt)`), ["First", "two.gif"]);
	const address = await browser.evaluate("location.href");
	await browser.click(`${grid} button`);
	await browser.settled(viewer);
	await browser.wait(`document.querySelector('${viewer} img[alt="First"]')`);
	await browser.call("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowRight", code: "ArrowRight" });
	await browser.wait(`document.querySelector('${viewer} img[alt="two.gif"]')`);
	await browser.escape();
	await browser.wait(`!document.querySelector("${viewer}")`);
	assert.equal(await browser.evaluate("location.href"), address);
	await browser.reload();
	await browser.wait(`document.querySelectorAll("${grid} img").length === 2`);
});

it("downloads files at the 25 MiB limit once and skips larger files", async (t) => {
	const { folder, browser, ask, origin } = await openTranscript(t, () => "![](large.gif) ![](limit.gif)");
	const limit = 25 * 1024 * 1024;
	for (const [name, size] of [["large.gif", limit + 1], ["limit.gif", limit]] as const) {
		const path = join(folder, name);
		await writeFile(path, pixel);
		await truncate(path, size);
	}
	await browser.evaluate(`{
		const original = window.fetch;
		window.downloads = [];
		window.fetch = (input, options) => {
			const url = new URL(input.url ?? input, location.href);
			if (url.pathname.endsWith('.gif')) downloads.push(url.href);
			return original(input, options);
		};
	}`);
	await ask();
	await browser.wait(`document.querySelector('${grid} img[alt="limit.gif"]')`);
	const urls = await browser.evaluate<string[]>("downloads");
	assert.deepEqual(urls.map((url) => new URL(url).pathname.split("/").at(-1)), ["limit.gif"]);
	assert.equal(new URL(urls[0]).origin, origin);
	const replay = await fetch(urls[0], { redirect: "error" });
	assert.ok([401, 403].includes(replay.status), `expected single-use URL rejection, got ${replay.status}`);
});

it("preserves order and releases broken, displayed and late images on cancellation", async (t) => {
	const { folder, browser, ask } = await openTranscript(t, () =>
		"![](first.gif) ![](second.gif) ![](bad.gif) ![](late.gif)");
	for (const name of ["first.gif", "second.gif", "late.gif"]) await writeFile(join(folder, name), pixel);
	await writeFile(join(folder, "bad.gif"), "not a picture");

	// Hold the first download and the last decode separately: a decode can finish after abort.
	await browser.evaluate(`{
		const original = window.fetch;
		const revoke = URL.revokeObjectURL;
		window.first = Promise.withResolvers();
		window.late = { download: Promise.withResolvers(), decode: Promise.withResolvers() };
		window.revoked = [];
		window.fetch = async (input, options) => {
			const response = await original(input, options);
			const name = new URL(response.url).pathname.split('/').at(-1);
			if (name === 'first.gif') await first.promise;
			if (name === 'late.gif') {
				late.signal = options.signal;
				await late.download.promise;
			}
			return response;
		};
		URL.revokeObjectURL = url => {
			revoked.push(url);
			revoke(url);
		};
	}`);
	await ask();
	const names = `Array.from(document.querySelectorAll("${grid} img"), im => im.alt)`;
	await browser.wait(`revoked.length === 1 && ${names}.length === 1`);
	assert.deepEqual(await browser.evaluate(names), ["second.gif"]);
	await browser.evaluate("first.resolve()");
	await browser.wait(`${names}.length === 2`);
	assert.deepEqual(await browser.evaluate(names), ["first.gif", "second.gif"]);

	const displayed = await browser.evaluate<string[]>(`Array.from(document.querySelectorAll("${grid} img"), im => im.src)`);
	await browser.evaluate(`{
		const decode = HTMLImageElement.prototype.decode;
		HTMLImageElement.prototype.decode = async function () {
			await decode.call(this);
			late.src = this.src;
			await late.decode.promise;
		};
		late.download.resolve();
	}`);
	await browser.wait("late.src");

	// Navigate within the page so the browser itself cannot clean up the URLs for us.
	await browser.evaluate(`history.pushState(null, '', '/'); dispatchEvent(new PopStateEvent('popstate'))`);
	await browser.wait(`!document.querySelector("${grid}") && late.signal.aborted`);
	assert.deepEqual(await browser.evaluate("revoked.slice(1).sort()"), displayed.sort());
	await browser.evaluate("late.decode.resolve()");
	await browser.wait("revoked.includes(late.src)");
});
