import { defineRule } from "@oxlint/plugins";

import type { ESTree } from "@oxlint/plugins";

const EFFECT_HOOKS = new Set(["useEffect", "useLayoutEffect"]);

function isEffectCall(node: ESTree.Node): node is ESTree.CallExpression {
	return node.type === "CallExpression" && node.callee.type === "Identifier" && EFFECT_HOOKS.has(node.callee.name);
}

/** Return whether the node sits in the callback passed to an effect hook, not in a nested handler. */
function isDirectlyInEffectCallback(node: ESTree.Node): boolean {
	let current: ESTree.Node | null = node.parent;
	let functionsSeen = 0;
	while (current !== null && current.type !== "Program") {
		if (current.type === "ArrowFunctionExpression" || current.type === "FunctionExpression") {
			functionsSeen += 1;
			const parent: ESTree.Node | null = current.parent;
			if (parent !== null && isEffectCall(parent) && parent.arguments[0] === current) return functionsSeen === 1;
		}
		current = current.parent;
	}
	return false;
}

/** Disallow raw fetch inside an effect; data goes through the project's API client layer. */
export const noFetchInEffectRule = defineRule({
	meta: {
		type: "problem",
		docs: { description: "Disallow calling fetch directly inside useEffect." },
		messages: {
			fetchInEffect:
				"Raw `fetch` inside an effect. Load data in a server component or through the API client layer so errors, auth and caching live in one place.",
		},
		schema: [],
	},
	createOnce(context) {
		return {
			CallExpression(node) {
				if (node.callee.type === "Identifier" && node.callee.name === "fetch" && isDirectlyInEffectCallback(node)) {
					context.report({ node, messageId: "fetchInEffect" });
				}
			},
		};
	},
});
