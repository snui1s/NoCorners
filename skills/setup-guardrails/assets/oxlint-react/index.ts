import { eslintCompatPlugin } from "@oxlint/plugins";

import { noFetchInEffectRule } from "./rules/no-fetch-in-effect.ts";
import { noHardcodedColourInClassNameRule } from "./rules/no-hardcoded-colour-in-classname.ts";
import { noUnneededUseClientRule } from "./rules/no-unneeded-use-client.ts";

/** React and Next.js rules that sit beside the generic anti-slop plugin without changing it. */
const antiSlopReactPlugin = eslintCompatPlugin({
	meta: { name: "anti-slop-react" },
	rules: {
		"no-fetch-in-effect": noFetchInEffectRule,
		"no-hardcoded-colour-in-classname": noHardcodedColourInClassNameRule,
		"no-unneeded-use-client": noUnneededUseClientRule,
	},
});

export default antiSlopReactPlugin;
