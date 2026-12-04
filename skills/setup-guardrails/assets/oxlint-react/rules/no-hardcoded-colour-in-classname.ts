import { defineRule } from "@oxlint/plugins";

import type { ESTree } from "@oxlint/plugins";

const COLOUR_UTILITIES =
	"text|bg|border|ring|fill|stroke|from|to|via|outline|shadow|divide|decoration|accent|caret|placeholder";
const COLOUR_PROPERTIES =
	"color|background-color|background|border-color|fill|stroke|outline-color|caret-color|accent-color|text-decoration-color";
const COLOUR_VALUE = "#|rgb|rgba|hsl|hsla|oklch|oklab|color-mix|lab|lch";
const PALETTE =
	"slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
// Values that read a CSS variable are token-based. Percent and 3-digit radii are the circle and pill idioms.
const HARDCODED = new RegExp(
	String.raw`(?:^|[\s:!])(?:(?:${COLOUR_UTILITIES})-\[(?:color:)?(?![^\]]*var\()(?:${COLOUR_VALUE})|\[(?:${COLOUR_PROPERTIES}):(?![^\]]*var\()(?:${COLOUR_VALUE})|rounded(?:-[a-z]{1,2})?-\[\d{1,2}(?:\.\d+)?(?:px|rem|em)\])`,
);
// Tailwind's default palette. Some projects map their tokens onto it, so this check is opt-in.
const PALETTE_CLASS = new RegExp(String.raw`(?:^|[\s:!])(?:${COLOUR_UTILITIES})-(?:${PALETTE})-\d{2,3}(?:\/\d+)?(?=$|\s)`);
// A whole style value that is a literal colour, such as "#fff" or "rgb(1, 2, 3)".
const STYLE_COLOUR = /^\s*(?![^]*var\()(?:#[0-9a-fA-F]{3,8}\b|(?:rgba?|hsla?|oklch|oklab|color-mix|lab|lch)\()/;
const CLASS_HELPERS = new Set(["cn", "clsx", "cva", "twMerge", "classNames"]);

type Context = "className" | "style" | null;

function isAttribute(node: ESTree.Node, name: string): boolean {
	return node.type === "JSXAttribute" && node.name.type === "JSXIdentifier" && node.name.name === name;
}

function enclosingContext(node: ESTree.Node): Context {
	let current: ESTree.Node | null = node.parent;
	while (current !== null && current.type !== "Program") {
		if (isAttribute(current, "className")) return "className";
		if (isAttribute(current, "style")) return "style";
		if (current.type === "CallExpression" && current.callee.type === "Identifier" && CLASS_HELPERS.has(current.callee.name)) {
			return "className";
		}
		current = current.parent;
	}
	return null;
}

/** Disallow hard-coded colour and radius values in class names and colours in style props; design tokens carry them. */
export const noHardcodedColourInClassNameRule = defineRule({
	meta: {
		type: "problem",
		docs: {
			description: "Disallow arbitrary colour and radius values in Tailwind class names, and literal colours in style props; use the design tokens.",
		},
		messages: {
			hardcoded:
				"Hard-coded colour or radius in a class name. Use a token from the theme (for example `bg-brand`, `rounded-md`) so theme and dark mode keep working.",
			style:
				"Hard-coded colour in a style prop. Read a token instead (for example `var(--brand)`) so theme and dark mode keep working.",
			palette:
				"Tailwind palette colour in a class name. Use a token from the theme (for example `bg-brand`) so theme and dark mode keep working.",
		},
		schema: [
			{
				type: "object",
				properties: { forbidPalette: { type: "boolean" } },
				additionalProperties: false,
			},
		],
		defaultOptions: [{ forbidPalette: false }],
	},
	createOnce(context) {
		function check(node: ESTree.Node, text: string): void {
			const where = enclosingContext(node);
			if (where === "style") {
				if (STYLE_COLOUR.test(text)) context.report({ node, messageId: "style" });
				return;
			}
			if (where !== "className") return;
			if (HARDCODED.test(text)) {
				context.report({ node, messageId: "hardcoded" });
				return;
			}
			const option = context.options?.[0];
			const forbidPalette = option !== null && option !== undefined && !Array.isArray(option) && option.forbidPalette === true;
			if (forbidPalette && PALETTE_CLASS.test(text)) {
				context.report({ node, messageId: "palette" });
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
