import assert from "node:assert/strict";
import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { it } from "node:test";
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

it("opens local pictures in a dialog without leaving the transcript", async (t) => {
	const folder = await mkdtemp(join(tmpdir(), "inline-image-"));
	t.after(() => rm(folder, { recursive: true, force: true }));
	const plugin = join(folder, "plugin");
	for (const file of ["plugin.json", "plugin.ts", "web.tsx", "images.ts"])
		await cp(file, join(plugin, file));
	const pixel = Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==", "base64");
	await writeFile(join(folder, "one image.gif"), pixel);
	const second = join(folder, "two.gif");
	await writeFile(second, pixel);
	await writeFile(join(folder, "bad.png"), "not a picture");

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
		script: [`![First](one%20image.gif) and \`${second}\`\n\n![Missing](gone.png) ![Broken](bad.png)`],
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
	await browser.type("[data-message]", "Show me the pictures");
	await browser.enter();
	await browser.wait('document.querySelector("[data-transcript-quote]")');
	const grid = "[data-transcript-answer] [data-inline-images]";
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
