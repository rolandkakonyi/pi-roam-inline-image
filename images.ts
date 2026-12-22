import { marked } from "marked";

export type Picture = { path: string; alt: string };

const raster = /\.(?:png|jpe?g|gif|webp|avif|bmp|ico)$/i;
const nonlocal = /^(?:[a-z][\w+.-]*:|[/\\]{2})|[\x00-\x1f]/i;

export function picturesIn(markdown: string): Picture[] {
	if (!markdown.includes("![") && !markdown.includes("`")) return [];
	const pictures = new Map<string, Picture>();
	marked.walkTokens(marked.lexer(markdown), (token) => {
		if (token.type !== "image" && token.type !== "codespan") return;
		let path = token.text;
		if (token.type === "image") {
			try {
				path = decodeURIComponent(token.href);
			} catch {
				return;
			}
		}
		if (!raster.test(path) || nonlocal.test(path)) return;
		if (token.type === "codespan" && /\s/.test(path) && !path.startsWith("/")) return;
		if (!pictures.has(path) || token.type === "image") {
			pictures.set(path, { path, alt: token.type === "image" ? token.text : "" });
		}
	});
	return [...pictures.values()];
}
