import { defineRule } from "@oxlint/plugins";

import type { ESTree } from "@oxlint/plugins";

const COLOUR_UTILITIES =
	"text|bg|border|ring|fill|stroke|from|to|via|outline|shadow|divide|decoration|accent|caret|placeholder";
const COLOUR_VALUE = "#|rgb|rgba|hsl|hsla|oklch|oklab|color-mix|lab|lch";
const HARDCODED = new RegExp(
	// Values that read a CSS variable are token-based. Percent and 3-digit radii are the circle and pill idioms.
	String.raw`(?:^|[\s:!])(?:(?:${COLOUR_UTILITIES})-\[(?![^\]]*var\()(?:${COLOUR_VALUE})|rounded(?:-[a-z]{1,2})?-\[\d{1,2}(?:\.\d+)?(?:px|rem|em)\])`,
);
const CLASS_HELPERS = new Set(["cn", "clsx", "cva", "twMerge", "classNames"]);

function isClassNameAttribute(node: ESTree.Node): boolean {
	return node.type === "JSXAttribute" && node.name.type === "JSXIdentifier" && node.name.name === "className";
}

function insideClassNameContext(node: ESTree.Node): boolean {
	let current: ESTree.Node | null = node.parent;
	while (current !== null && current.type !== "Program") {
		if (isClassNameAttribute(current)) return true;
		if (current.type === "CallExpression" && current.callee.type === "Identifier" && CLASS_HELPERS.has(current.callee.name)) {
			return true;
		}
		current = current.parent;
	}
	return false;
}

/** Disallow hard-coded colour and radius values in class names; design tokens carry them. */
export const noHardcodedColourInClassNameRule = defineRule({
	meta: {
		type: "problem",
		docs: {
			description: "Disallow arbitrary colour and radius values in Tailwind class names; use the design tokens.",
		},
		messages: {
			hardcoded:
				"Hard-coded colour or radius in a class name. Use a token from the theme (for example `bg-brand`, `rounded-md`) so theme and dark mode keep working.",
		},
		schema: [],
	},
	createOnce(context) {
		function check(node: ESTree.Node, text: string): void {
			if (HARDCODED.test(text) && insideClassNameContext(node)) {
				context.report({ node, messageId: "hardcoded" });
			}
		}
		return {
			Literal(node) {
				if (typeof node.value === "string") check(node, node.value);
			},
			TemplateElement(node) {
				check(node, node.value.cooked ?? node.value.raw);
			},
		};
	},
});
