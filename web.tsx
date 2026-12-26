// The page facet: a part of every composer that shows Quote beside a selection in the replies above it.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { composerPart } from "@earendil-works/pi-roam/v1/web/transcript";
import { messages } from "./messages.ts";
import { quoteSelectionPlugin } from "./plugin.ts";
import { QuoteSelection } from "./quote-selection.tsx";

export default defineFacet((_host, self) => {
	// The row under the field takes no room while its parts draw nothing in it.
	composerPart(self, { slot: "below", part: quoteSelectionPlugin.id("quote"), component: QuoteSelection });
	self.contribute(Translations, messages.translations);
});
