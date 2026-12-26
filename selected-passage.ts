// The passage a person selected in one of the agent's replies: its words as a Markdown quote, and where it is.

/** An agent's reply in the transcript. */
const ANSWER = "[data-transcript-answer]";

/** A selected passage: its words, and its first and last line on the screen. */
export type Passage = { readonly text: string; readonly first: DOMRect; readonly last: DOMRect };

/** The passage selected in one reply inside `view`; none for any other selection. */
export function selectedPassage(view: Element): Passage | undefined {
	const selection = view.ownerDocument.getSelection();
	if (selection === null || selection.isCollapsed || selection.rangeCount === 0) return undefined;
	const range = selection.getRangeAt(0);
	const answer = elementOf(range.startContainer)?.closest(ANSWER);
	if (answer === null || answer === undefined || !view.contains(answer) || !endsIn(answer, range)) return undefined;
	const words = selection.toString();
	if (words.trim() === "") return undefined;
	const rects = [...range.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0);
	const first = rects[0];
	const last = rects.at(-1);
	if (first === undefined || last === undefined) return undefined;
	const code = elementOf(range.commonAncestorContainer)?.closest("pre") != null;
	return { text: code ? fenced(words) : words, first, last };
}

/** `text` as a Markdown blockquote in a paragraph of its own. */
export function blockquote(text: string): string {
	const lines = text
		.replace(/\r\n?/g, "\n")
		.replace(/^(?:[^\S\n]*\n)+/, "")
		.trimEnd()
		.split("\n");
	return `${lines.map((line) => (line.trim() === "" ? ">" : `> ${line}`)).join("\n")}\n\n`;
}

/** `code` in a fence longer than any run of backticks in it. */
function fenced(code: string): string {
	const longest = Math.max(2, ...[...code.matchAll(/`+/g)].map(([run]) => run.length));
	const fence = "`".repeat(longest + 1);
	return `${fence}\n${code.replace(/^\n+/, "").trimEnd()}\n${fence}`;
}

/** Whether `range` ends in `answer`; a triple-click's range ends just past it, with no words of what follows. */
function endsIn(answer: Element, range: Range): boolean {
	if (answer.contains(range.endContainer)) return true;
	const rest = range.cloneRange();
	rest.setStartAfter(answer);
	return rest.toString().trim() === "";
}

function elementOf(node: Node): Element | null {
	return node instanceof Element ? node : node.parentElement;
}
