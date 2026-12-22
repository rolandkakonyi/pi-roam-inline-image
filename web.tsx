import { ImageGrid, ImageViewer, type ImageViewerItem } from "@earendil-works/elanor-react";
import {
	type Context,
	defineFacet,
	idOf,
	lastName,
	resolvedPath,
	type SessionId,
	sessionOf,
	withAbortSignal,
} from "@earendil-works/pi-roam/v1";
import { Machine, ThisDevice } from "@earendil-works/pi-roam/v1/environments";
import { Files } from "@earendil-works/pi-roam/v1/files";
import { Components, componentOf, type PlainAccess, useAction, useHeld, useThings } from "@earendil-works/pi-roam/v1/web";
import { useRoute } from "@earendil-works/pi-roam/v1/web/kit";
import { useConversationLocation } from "@earendil-works/pi-roam/v1/web/sessions";
import { AnswerFoot, type AnswerFootProps } from "@earendil-works/pi-roam/v1/web/transcript";
import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { type Picture, picturesIn } from "./images.ts";

export default defineFacet((_host, self) => {
	self.contribute(Components, [componentOf(AnswerFoot, Foot, { replaces: true })]);
});

function Foot(props: AnswerFootProps) {
	const { markdown } = props.answer;
	const pictures = useMemo(() => picturesIn(markdown), [markdown]);
	return (
		<>
			{pictures.length > 0 && <Previews pictures={pictures} />}
			<props.BuiltIn {...props} />
		</>
	);
}

function Previews({ pictures }: { pictures: Picture[] }) {
	const route = useRoute();
	if (route.kind !== "target" && route.kind !== "at") return null;
	return <SessionImages session={sessionOf(route.target.workspace)} pictures={pictures} />;
}

function SessionImages({ session, pictures }: { session: SessionId; pictures: Picture[] }) {
	const location = useConversationLocation(session, undefined);
	const devices = useThings(session, { kind: ThisDevice });
	const device = devices.kind === "ready" ? devices.rows.at(-1) : undefined;
	const chosen = location.kind === "ready" ? location.chosen : undefined;
	const machine = chosen?.machine ?? (chosen === null && device ? idOf(Machine, device) : undefined);
	const hold = useHeld(Files, machine ? { workspace: session, machine } : undefined, ["home"] as const);
	if (hold.kind !== "ready") return null;
	const { home } = hold.held.data;
	const folder = chosen?.folder ?? (home.kind === "found" ? home.home : undefined);
	if (!folder) return null;
	return (
		<Gallery
			key={JSON.stringify([session, machine, folder])}
			files={hold.held.plain}
			folder={folder}
			pictures={pictures}
		/>
	);
}

type Access = PlainAccess<typeof Files>;

async function load(files: Access, path: string, alt: string, ctx: Context): Promise<ImageViewerItem | undefined> {
	const file = await files.info({ path }, ctx);
	if (file.kind !== "file" || file.size > 25 * 1024 * 1024) return;
	const { url } = await files.download({ path, lasts: "once" }, ctx);
	const response = await fetch(url, { signal: ctx.abortSignal });
	if (!response.ok) return;
	const src = URL.createObjectURL(await response.blob());
	const image = new Image();
	image.src = src;
	try {
		await image.decode();
	} catch {
		URL.revokeObjectURL(src);
		return;
	}
	const filename = lastName(path);
	return { src, alt: alt || filename, filename, width: image.naturalWidth, height: image.naturalHeight };
}

function Gallery({ files, folder, pictures }: { files: Access; folder: string; pictures: Picture[] }) {
	const [handle] = useState(() => ImageViewer.createHandle<ImageViewerItem>());
	const [items, setItems] = useState<ImageViewerItem[]>([]);
	const run = useEffectEvent(useAction().overlap);
	useEffect(() => {
		const controller = new AbortController();
		const { signal } = controller;
		// Keep Markdown order even when a later download finishes first.
		const loaded: ImageViewerItem[] = [];
		const paths = new Map(pictures.map(({ path, alt }) => [resolvedPath(folder, path), alt]));
		setItems([]);
		for (const [index, [path, alt]] of [...paths].entries()) {
			if (!path) continue;
			void run((ctx) => load(files, path, alt, withAbortSignal(signal, ctx))).then((result) => {
				if (result.kind !== "done" || !result.value) return;
				if (signal.aborted) return URL.revokeObjectURL(result.value.src);
				loaded[index] = result.value;
				setItems(loaded.filter(Boolean));
			});
		}
		return () => {
			controller.abort();
			loaded.forEach(({ src }) => URL.revokeObjectURL(src));
		};
	}, [files, folder, pictures]);

	if (items.length === 0) return null;
	return (
		<>
			<ImageGrid.Root data-inline-images="" style={{ marginBlock: "0.75em" }}>
				{items.map(({ src, alt, width, height }, index) => (
					<ImageGrid.Item key={src} render={<ImageViewer.Trigger handle={handle} pictures={items} index={index} />}>
						<ImageGrid.Image src={src} alt={alt} width={width} height={height} />
					</ImageGrid.Item>
				))}
			</ImageGrid.Root>
			<ImageViewer.Root handle={handle}>
				<ImageViewer.Popup data-inline-viewer="" zoom={{}}>
					<ImageViewer.Picture />
					<ImageViewer.Actions>
						<ImageViewer.Download />
					</ImageViewer.Actions>
					<ImageViewer.Close />
					{items.length > 1 && (
						<>
							<ImageViewer.Previous />
							<ImageViewer.Next />
						</>
					)}
				</ImageViewer.Popup>
			</ImageViewer.Root>
		</>
	);
}
