// The Quote button beside a selection in the agent's replies. It is a part of the composer, which gives it `insert`:
// it finds the conversation's view around that composer, and follows the selections made in that view alone.

import { Button } from "@earendil-works/elanor-react";
import { ReplyIcon, useMessages } from "@earendil-works/pi-roam/v1/web";
import type { ComposerButtonProps } from "@earendil-works/pi-roam/v1/web/transcript";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { messages } from "./messages.ts";
import styles from "./quote-selection.module.css";
import { blockquote, type Passage, selectedPassage } from "./selected-passage.ts";

/** Shows Quote beside a passage selected in the replies of the composer's conversation. */
export function QuoteSelection({ insert, focus }: ComposerButtonProps) {
	// The conversation's view: `undefined` until looked up, `null` where the composer has no transcript.
	const [view, setView] = useState<Element | null>();
	const find = useCallback((element: HTMLElement | null) => {
		if (element !== null) setView(element.closest("[data-attach-drop]"));
	}, []);
	// The mark is there for the first render only: left in place, it would give the empty row room.
	if (view === undefined) return <span ref={find} />;
	return view === null ? null : <QuoteButton focus={focus} insert={insert} view={view} />;
}

function QuoteButton({ view, insert, focus }: Pick<ComposerButtonProps, "insert" | "focus"> & { view: Element }) {
	const { t } = useMessages(messages);
	const passage = usePassage(view);
	const button = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		if (button.current !== null && passage !== undefined) place(button.current, passage, view);
	}, [passage, view]);
	if (passage === undefined) return null;
	const quote = () => {
		insert(`${startsLine(view) ? "" : "\n\n"}${blockquote(passage.text)}`);
		view.ownerDocument.getSelection()?.removeAllRanges();
		focus();
	};
	return createPortal(
		// biome-ignore lint/a11y/noStaticElementInteractions: keeps a press on its button from clearing the selection.
		<div
			className={styles.popup}
			data-quote-selection=""
			onMouseDown={(event) => event.preventDefault()}
			ref={button}
		>
			<Button hierarchy="tertiary" iconStart={<ReplyIcon />} onClick={quote}>
				{t("quote")}
			</Button>
		</div>,
		view.ownerDocument.body,
	);
}

/** The passage selected in `view`, once the mouse is up; read again as the page scrolls or resizes. */
function usePassage(view: Element): Passage | undefined {
	const [passage, setPassage] = useState<Passage>();
	useEffect(() => {
		const page = view.ownerDocument;
		const window = page.defaultView!;
		let dragging = false;
		let frame = 0;
		const read = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => setPassage(dragging ? undefined : selectedPassage(view)));
		};
		const down = (event: PointerEvent) => {
			// A press on Quote itself is no new selection.
			if (event.target instanceof Element && event.target.closest("[data-quote-selection]") !== null) return;
			dragging = event.pointerType === "mouse" && event.button === 0;
		};
		const up = () => {
			dragging = false;
			read();
		};
		const stop = new AbortController();
		const { signal } = stop;
		page.addEventListener("selectionchange", read, { signal });
		page.addEventListener("pointerdown", down, { signal, capture: true });
		page.addEventListener("pointerup", up, { signal, capture: true });
		page.addEventListener("pointercancel", up, { signal, capture: true });
		page.addEventListener("scroll", read, { signal, capture: true, passive: true });
		window.addEventListener("resize", read, { signal });
		return () => {
			stop.abort();
			cancelAnimationFrame(frame);
		};
	}, [view]);
	return passage;
}

/** The room between the button and the passage, and between the button and the view's edges. */
const GAP = 8;

/**
 * Puts `button` above the passage's first line, or below its last where there is no room; on a touch screen just above
 * the composer, clear of the system's own menu beside the selection.
 */
function place(button: HTMLElement, { first, last }: Passage, view: Element): void {
	const edges = view.getBoundingClientRect();
	const { width, height } = button.getBoundingClientRect();
	const composer = view.querySelector("[data-composer-field]")?.getBoundingClientRect();
	const above = first.top - height - GAP;
	const fits = above >= edges.top;
	const touch = composer !== undefined && matchMedia("(pointer: coarse)").matches;
	const line = touch ? composer : fits ? first : last;
	const top = touch ? composer.top - height - GAP : fits ? above : last.bottom + GAP;
	const left = line.left + line.width / 2 - width / 2;
	button.style.top = `${clamp(top, edges.top + GAP, edges.bottom - height - GAP)}px`;
	button.style.left = `${clamp(left, edges.left + GAP, edges.right - width - GAP)}px`;
	// A passage scrolled out of the view takes its button along.
	button.style.visibility = last.bottom < edges.top || first.top > edges.bottom ? "hidden" : "visible";
}

function clamp(value: number, min: number, max: number): number {
	return Math.max(min, Math.min(value, max));
}

/** Whether the message in `view`'s composer is empty or ends in a line break. */
function startsLine(view: Element): boolean {
	const text = view.querySelector<HTMLElement>("[data-message]")?.innerText ?? "";
	return text.trim() === "" || text.endsWith("\n");
}
