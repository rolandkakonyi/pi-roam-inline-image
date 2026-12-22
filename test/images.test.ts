import assert from "node:assert/strict";
import { it } from "node:test";
import { picturesIn } from "../images.ts";

it("keeps image order and descriptions across Markdown and file chips", () => {
	assert.deepEqual(
		picturesIn("`one.png` and ![Second](two%20words.JPG)\n\n![First](one.png)\n\n- `/tmp/my image.webp`"),
		[
			{ path: "one.png", alt: "First" },
			{ path: "two words.JPG", alt: "Second" },
			{ path: "/tmp/my image.webp", alt: "" },
		],
	);
});

it("ignores examples, commands, ordinary links, unsupported formats and nonlocal sources", () => {
	assert.deepEqual(picturesIn([
		"```md", "![Example](one.png)", "```", "",
		"[Link](two.png) `convert in.jpg out.png` ![](vector.svg) ![](bad%ZZ.png)",
		"![Remote](https://example.com/image.jpg) ![](//example.com/b.png) `data:image/png,abc.png`",
	].join("\n")), []);
});
