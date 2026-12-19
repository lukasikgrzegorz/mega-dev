// .s01e03-render/node_modules/svelte/src/constants.js
var UNINITIALIZED = Symbol("uninitialized");
// .s01e03-render/node_modules/svelte/src/escaping.js
var ATTR_REGEX = /[&"<]/g;
var CONTENT_REGEX = /[&<]/g;
/**
* @template V
* @param {V} value
* @param {boolean} [is_attr]
*/
function escape_html(value, is_attr) {
	const str = String(value ?? "");
	const pattern = is_attr ? ATTR_REGEX : CONTENT_REGEX;
	pattern.lastIndex = 0;
	let escaped = "";
	let last = 0;
	while (pattern.test(str)) {
		const i = pattern.lastIndex - 1;
		const ch = str[i];
		escaped += str.substring(last, i) + (ch === "&" ? "&amp;" : ch === "\"" ? "&quot;" : "&lt;");
		last = i + 1;
	}
	return escaped + str.substring(last);
}
// .s01e03-render/node_modules/svelte/src/internal/shared/utils.js
var is_array = Array.isArray;
var has_own_property = Object.prototype.hasOwnProperty;
var noop = () => {};
/**
* `array.push(...items)` overflows the stack for large `items`.
* @template T
* @param {T[]} array
* @param {T[]} items
*/
function push_array(array, items) {
	for (var i = 0; i < items.length; i++) array.push(items[i]);
}
/**
* TODO replace with Promise.withResolvers once supported widely enough
* @template [T=void]
*/
function deferred() {
	/** @type {(value: T) => void} */
	var resolve;
	/** @type {(reason: any) => void} */
	var reject;
	return {
		promise: new Promise((res, rej) => {
			resolve = res;
			reject = rej;
		}),
		resolve,
		reject
	};
}
// .s01e03-render/node_modules/svelte/src/internal/shared/attributes.js
/**
* `<div translate={false}>` should be rendered as `<div translate="no">` and _not_
* `<div translate="false">`, which is equivalent to `<div translate="yes">`. There
* may be other odd cases that need to be added to this list in future
* @type {Record<string, Map<any, string>>}
*/
var replacements = { translate: /* @__PURE__ */ new Map([[true, "yes"], [false, "no"]]) };
/**
* @template V
* @param {string} name
* @param {V} value
* @param {boolean} [is_boolean]
* @returns {string}
*/
function attr(name, value, is_boolean = false) {
	if (name === "hidden" && value !== "until-found") is_boolean = true;
	if (value == null || is_boolean && !value && value !== "") return "";
	const normalized = has_own_property.call(replacements, name) && replacements[name].get(value) || value;
	return ` ${name}${is_boolean ? `=""` : `="${escape_html(normalized, true)}"`}`;
}
/**
* Preserve Svelte's historical handling of falsy values at the top level.
* TODO Svelte 6 revisit this, and likely turn all falsy values into the empty string
* @param {any} value
*/
function clsx(value) {
	return typeof value === "object" ? merge_classes(value) : value ?? "";
}
var whitespace = /[ \t\n\r\f\v\u00a0\ufeff]+/;
/**
* Like clsx, but `false` can remove classes added earlier, even across nested arrays.
* Index occurrences so each token is added and removed at most once, rather than
* scanning the accumulated string for every removal (including repeated misses).
* @param {any} value
* @returns {string}
*/
function merge_classes(value) {
	/** @type {string[]} */
	var parts = [];
	/** @type {Map<string, number[]>} */
	var classes = /* @__PURE__ */ new Map();
	/** @param {string} part */
	function append(part) {
		var index = parts.length;
		parts.push(part);
		if (!whitespace.test(part)) {
			var occurrences = classes.get(part);
			if (occurrences) occurrences.push(index);
			else classes.set(part, [index]);
		}
	}
	function pop() {
		parts.pop();
		while (parts[parts.length - 1] === "") parts.pop();
	}
	/** @param {any} value */
	function visit(value) {
		if (!value) return;
		if (typeof value === "string" || typeof value === "number") {
			if (parts.length) append(" ");
			for (var part of ("" + value).match(/[^ \t\n\r\f\v\u00a0\ufeff]+|[ \t\n\r\f\v\u00a0\ufeff]/g) || []) append(part);
		} else if (is_array(value)) for (var i = 0; i < value.length; i++) visit(value[i]);
		else if (typeof value === "object") for (var key in value) {
			var enabled = value[key];
			if (enabled && key) visit(key);
			else if (enabled === false) for (var name of key.split(whitespace)) {
				var occurrences = classes.get(name);
				if (!occurrences) continue;
				classes.delete(name);
				for (var index of occurrences) if (index < parts.length - 2) parts[index] = parts[index + 1] = "";
				else {
					pop();
					pop();
				}
			}
		}
	}
	visit(value);
	return parts.join("");
}
/**
* @param {string} classname
* @param {string} key
*/
function remove_class(classname, key) {
	var a = 0;
	while ((a = classname.indexOf(key, a)) >= 0) {
		var b = a + key.length;
		if ((a === 0 || whitespace.test(classname[a - 1])) && (b === classname.length || whitespace.test(classname[b]))) {
			if (b === classname.length) return classname.substring(0, a - 1);
			classname = classname.substring(0, a) + classname.substring(b + 1);
		} else a = b;
	}
	return classname;
}
/**
* @param {any} value
* @param {string | null} [hash]
* @param {Record<string, boolean>} [directives]
* @returns {string | null}
*/
function to_class(value, hash, directives) {
	var classname = value == null ? "" : "" + value;
	if (hash) classname = classname ? classname + " " + hash : hash;
	if (directives) {
		for (var key of Object.keys(directives)) if (directives[key]) classname = classname ? classname + " " + key : key;
		else if (classname.length) classname = remove_class(classname, key);
	}
	return classname === "" ? null : classname;
}
/**
*
* @param {Record<string,any>} styles
* @param {boolean} important
*/
function append_styles(styles, important = false) {
	var separator = important ? " !important;" : ";";
	var css = "";
	for (var key of Object.keys(styles)) {
		var value = styles[key];
		if (value != null && value !== "") css += " " + key + ": " + value + separator;
	}
	return css;
}
/**
* @param {string} name
* @returns {string}
*/
function to_css_name(name) {
	if (name[0] !== "-" || name[1] !== "-") return name.toLowerCase();
	return name;
}
/**
* @param {any} value
* @param {Record<string, any> | [Record<string, any>, Record<string, any>]} [styles]
* @returns {string | null}
*/
function to_style(value, styles) {
	if (styles) {
		var new_style = "";
		/** @type {Record<string,any> | undefined} */
		var normal_styles;
		/** @type {Record<string,any> | undefined} */
		var important_styles;
		if (Array.isArray(styles)) {
			normal_styles = styles[0];
			important_styles = styles[1];
		} else normal_styles = styles;
		if (value) {
			value = String(value).trim();
			/** @type {boolean | '"' | "'"} */
			var in_str = false;
			var in_apo = 0;
			var reserved_names = [];
			if (normal_styles) reserved_names.push(...Object.keys(normal_styles).map(to_css_name));
			if (important_styles) reserved_names.push(...Object.keys(important_styles).map(to_css_name));
			var start_index = 0;
			var property = "";
			var name = null;
			const len = value.length;
			for (var i = 0; i <= len; i++) {
				var c = value[i];
				if (in_str) {
					if (in_str === c) in_str = false;
				} else if (c === "/" && value[i + 1] === "*") {
					var end = value.indexOf("*/", i + 2);
					if (end === -1) break;
					property += value.slice(start_index, i);
					i = end + 1;
					start_index = i + 1;
				} else if (c === "\"" || c === "'") in_str = c;
				else if (c === "(") in_apo++;
				else if (c === ")") in_apo--;
				else if (in_apo === 0) {
					if (c === ":" && name === null) name = to_css_name((property + value.slice(start_index, i)).trim());
					else if (c === ";" || i === len) {
						if (name !== null && !reserved_names.includes(name)) {
							property += value.slice(start_index, i);
							new_style += " " + property.trim() + ";";
						}
						start_index = i + 1;
						property = "";
						name = null;
					}
				}
			}
		}
		if (normal_styles) new_style += append_styles(normal_styles);
		if (important_styles) new_style += append_styles(important_styles, true);
		new_style = new_style.trim();
		return new_style === "" ? null : new_style;
	}
	return value == null ? null : String(value);
}
// .s01e03-render/node_modules/svelte/src/internal/client/constants.js
/** allow users to ignore aborted signal errors if `reason.name === 'StaleReactionError` */
var STALE_REACTION = new class StaleReactionError extends Error {
	name = "StaleReactionError";
	message = "The reaction that called `getAbortSignal()` was re-run or destroyed";
}();
globalThis.document?.contentType;
// .s01e03-render/node_modules/svelte/src/internal/server/hydration.js
var BLOCK_OPEN = `<!--[-->`;
var BLOCK_CLOSE = `<!--]-->`;
var EMPTY_COMMENT = `<!---->`;
// .s01e03-render/node_modules/svelte/src/utils.js
/**
* Attributes that are boolean, i.e. they are present or not present.
*/
var DOM_BOOLEAN_ATTRIBUTES = [
	"allowfullscreen",
	"async",
	"autofocus",
	"autoplay",
	"checked",
	"controls",
	"default",
	"disabled",
	"formnovalidate",
	"indeterminate",
	"inert",
	"ismap",
	"loop",
	"multiple",
	"muted",
	"nomodule",
	"novalidate",
	"open",
	"playsinline",
	"readonly",
	"required",
	"reversed",
	"seamless",
	"selected",
	"webkitdirectory",
	"defer",
	"disablepictureinpicture",
	"disableremoteplayback"
];
/**
* Returns `true` if `name` is a boolean attribute
* @param {string} name
*/
function is_boolean_attribute(name) {
	return DOM_BOOLEAN_ATTRIBUTES.includes(name);
}
[...DOM_BOOLEAN_ATTRIBUTES];
// .s01e03-render/node_modules/svelte/src/internal/server/errors.js
/**
* The node API `AsyncLocalStorage` is not available, but is required to use async server rendering.
* @param {void} values
* @returns {never}
*/
function async_local_storage_unavailable(values) {
	const error = /* @__PURE__ */ new Error(`async_local_storage_unavailable\nThe node API \`AsyncLocalStorage\` is not available, but is required to use async server rendering.\nhttps://svelte.dev/e/async_local_storage_unavailable`);
	error.name = "Svelte error";
	throw error;
}
/**
* Encountered asynchronous work while rendering synchronously.
* @param {void} values
* @returns {never}
*/
function await_invalid(values) {
	const error = /* @__PURE__ */ new Error(`await_invalid\nEncountered asynchronous work while rendering synchronously.\nhttps://svelte.dev/e/await_invalid`);
	error.name = "Svelte error";
	throw error;
}
/**
* `csp.nonce` was set while `csp.hash` was `true`. These options cannot be used simultaneously.
* @param {void} values
* @returns {never}
*/
function invalid_csp(values) {
	const error = /* @__PURE__ */ new Error(`invalid_csp\n\`csp.nonce\` was set while \`csp.hash\` was \`true\`. These options cannot be used simultaneously.\nhttps://svelte.dev/e/invalid_csp`);
	error.name = "Svelte error";
	throw error;
}
/**
* The `idPrefix` option cannot include `--`.
* @param {void} values
* @returns {never}
*/
function invalid_id_prefix(values) {
	const error = /* @__PURE__ */ new Error(`invalid_id_prefix\nThe \`idPrefix\` option cannot include \`--\`.\nhttps://svelte.dev/e/invalid_id_prefix`);
	error.name = "Svelte error";
	throw error;
}
/**
* Could not resolve `render` context.
* @param {void} values
* @returns {never}
*/
function server_context_required(values) {
	const error = /* @__PURE__ */ new Error(`server_context_required\nCould not resolve \`render\` context.\nhttps://svelte.dev/e/server_context_required`);
	error.name = "Svelte error";
	throw error;
}
// .s01e03-render/node_modules/svelte/src/internal/server/context.js
/** @import { SSRContext } from '#server' */
/** @type {SSRContext | null} */
var ssr_context = null;
/** `true` between a `save` thunk restoring `ssr_context` and the end of that synchronous segment */
var restored = false;
/** @param {SSRContext | null} v */
function set_ssr_context(v) {
	ssr_context = v;
}
/**
* Run `fn` with `context` active (and `restored = false` so inner `$.save` calls
* cannot consume an outer segment's `restored` flag), then restore the previous state.
* @template T
* @param {SSRContext | null} context
* @param {() => T} fn
* @returns {T}
*/
function with_ssr_context(context, fn) {
	var previous_context = ssr_context;
	var previous_restored = restored;
	ssr_context = context;
	restored = false;
	try {
		return fn();
	} finally {
		ssr_context = previous_context;
		restored = previous_restored;
	}
}
/**
* @param {Function} [fn]
*/
function push(fn) {
	ssr_context = {
		p: ssr_context,
		c: null,
		r: null,
		i: false
	};
}
function pop() {
	ssr_context = ssr_context.p;
}
// .s01e03-render/node_modules/svelte/src/internal/server/warnings.js
/**
* A `hydratable` value with key `%key%` was created, but at least part of it was not used during the render.

The `hydratable` was initialized in:
%stack%
* @param {{ "key": string; "stack": string }} values
*/
function unresolved_hydratable(values) {
	console.warn(`https://svelte.dev/e/unresolved_hydratable`);
}
// .s01e03-render/node_modules/svelte/src/internal/server/render-context.js
/** @import { AsyncLocalStorage } from 'node:async_hooks' */
/** @import { RenderContext } from '#server' */
/** @type {Promise<void> | null} */
var current_render = null;
/** @type {RenderContext | null} */
var context = null;
/** @returns {RenderContext} */
function get_render_context() {
	const store = context ?? als?.getStore();
	if (!store) server_context_required();
	return store;
}
/**
* @template T
* @param {() => Promise<T>} fn
* @returns {Promise<T>}
*/
async function with_render_context(fn) {
	context = { hydratable: {
		lookup: /* @__PURE__ */ new Map(),
		comparisons: [],
		unresolved_promises: /* @__PURE__ */ new Map()
	} };
	if (in_webcontainer()) {
		const { promise, resolve } = deferred();
		const previous_render = current_render;
		current_render = promise;
		await previous_render;
		return fn().finally(resolve);
	}
	try {
		if (als === null) async_local_storage_unavailable();
		return als.run(context, fn);
	} finally {
		context = null;
	}
}
/** @type {AsyncLocalStorage<RenderContext | null> | null} */
var als = null;
/** @type {Promise<void> | null} */
var als_import = null;
/**
*
* @returns {Promise<void>}
*/
function init_render_context() {
	als_import ??= import("node:async_hooks").then((hooks) => {
		als = new hooks.AsyncLocalStorage();
	}).then(noop, noop);
	return als_import;
}
function in_webcontainer() {
	return !!globalThis.process?.versions?.webcontainer;
}
// .s01e03-render/node_modules/svelte/src/internal/server/crypto.js
var text_encoder;
var crypto;
/** @param {string} module_name */
var obfuscated_import = (module_name) => import(
	/* @vite-ignore */
	module_name
);
/** @param {string} data */
async function sha256(data) {
	text_encoder ??= new TextEncoder();
	crypto ??= globalThis.crypto?.subtle?.digest ? globalThis.crypto : (await obfuscated_import("node:crypto")).webcrypto;
	return base64_encode(await crypto.subtle.digest("SHA-256", text_encoder.encode(data)));
}
/**
* @param {Uint8Array} bytes
* @returns {string}
*/
function base64_encode(bytes) {
	if (globalThis.Buffer) return globalThis.Buffer.from(bytes).toString("base64");
	let binary = "";
	for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
	return btoa(binary);
}
// .s01e03-render/node_modules/devalue/src/javascript-source.js
var SOURCE = Symbol("JavaScriptSource");
var JavaScriptSource = class JavaScriptSource {
	/**
	* @param {TemplateStringsArray} strings
	* @param {unknown[]} values
	*/
	constructor(strings, values) {
		this.strings = strings;
		this.values = values;
	}
	/**
	* @param {(value: unknown) => string} fn
	*/
	render(fn) {
		const { strings, values } = this;
		let result = strings[0];
		for (let i = 0; i < values.length; i++) {
			const value = values[i];
			result += JavaScriptSource.is_fragment(value) ? JavaScriptSource.from(value).render(fn) : fn(value);
			result += strings[i + 1];
		}
		return result;
	}
	/**
	* @param {(value: unknown) => void} fn
	* @param {Set<string>} reserved
	* @param {Set<readonly string[]>} templates
	*/
	visit(fn, reserved, templates) {
		const { strings, values } = this;
		if (!templates.has(strings)) {
			templates.add(strings);
			for (const string of strings) {
				const decoded = string.replace(/\\u(?:([\da-f]{4})|\{([\da-f]+)\})/gi, (escape, hex, code_point) => {
					const code = parseInt(hex || code_point, 16);
					return code < 128 ? String.fromCharCode(code) : escape;
				});
				for (const name of decoded.match(/[a-zA-Z_$][\w$]*/g) || []) reserved.add(name);
			}
		}
		for (const value of values) if (JavaScriptSource.is_fragment(value)) JavaScriptSource.from(value).visit(fn, reserved, templates);
		else fn(value);
	}
	/**
	* @param {unknown} value
	* @returns {value is JavaScriptFragment}
	*/
	static is_fragment(value) {
		return typeof value === "object" && value !== null && SOURCE in value;
	}
	/**
	* @param {JavaScriptFragment} fragment
	* @returns {JavaScriptSource}
	*/
	static from(fragment) {
		if (!JavaScriptSource.is_fragment(fragment)) throw new TypeError("Invalid JavaScript fragment");
		return fragment[SOURCE];
	}
};
/**
* @param {TemplateStringsArray} strings
* @param {...unknown} values
* @returns {JavaScriptFragment}
*/
function js(strings, ...values) {
	if (!Array.isArray(strings) || !Array.isArray(strings.raw)) throw new TypeError("`js` must be used as a tagged template, but was called as a regular function");
	return { [SOURCE]: new JavaScriptSource(strings, values) };
}
var MAX_ARRAY_INDEX = 2 ** 32 - 1 - 1;
// .s01e03-render/node_modules/devalue/src/utils.js
var name_chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_$";
var reserved_names = /^(?:do|if|in|for|int|let|new|try|var|byte|case|char|else|enum|goto|long|this|void|with|await|break|catch|class|const|final|float|short|super|throw|while|yield|delete|double|export|import|native|return|switch|throws|typeof|boolean|default|extends|finally|package|private|abstract|continue|debugger|function|volatile|interface|protected|transient|implements|instanceof|synchronized)$/;
/** @type {Record<string, string>} */
var escaped = {
	"<": "\\u003C",
	"\\": "\\\\",
	"\b": "\\b",
	"\f": "\\f",
	"\n": "\\n",
	"\r": "\\r",
	"	": "\\t",
	"\u2028": "\\u2028",
	"\u2029": "\\u2029"
};
var DevalueError = class extends Error {
	/**
	* @param {string} message
	* @param {string[]} keys
	* @param {any} [value] - The value that failed to be serialized
	* @param {any} [root] - The root value being serialized
	*/
	constructor(message, keys, value, root) {
		super(message);
		this.name = "DevalueError";
		this.path = keys.join("");
		this.value = value;
		this.root = root;
	}
};
/**
* Marks a Map key on the path being serialized. The key itself is recorded
* right after the marker, so nothing is formatted or allocated per entry.
*/
var MAP_KEY = Symbol();
/**
* Formats the path recorded on the way to the value being serialized — a
* property key, an array index, or `MAP_KEY` followed by a Map key — into
* the segments a `DevalueError` joins. Only runs when an error is raised.
* @param {any[]} keys
* @param {(key: any) => string} format_map_key
* @returns {string[]}
*/
function format_path(keys, format_map_key) {
	/** @type {string[]} */
	const path = [];
	for (let i = 0; i < keys.length; i += 1) {
		const segment = keys[i];
		if (segment === MAP_KEY) path.push(`.get(${format_map_key(keys[++i])})`);
		else if (typeof segment === "number") path.push(`[${segment}]`);
		else path.push(stringify_key(segment));
	}
	return path;
}
/** @param {any} thing */
function is_primitive(thing) {
	return thing === null || typeof thing !== "object" && typeof thing !== "function";
}
var object_proto_names = /* @__PURE__ */ Object.getOwnPropertyNames(Object.prototype).sort().join("\0");
/** @param {any} thing */
function is_plain_object(thing) {
	const proto = Object.getPrototypeOf(thing);
	return proto === Object.prototype || proto === null || Object.getPrototypeOf(proto) === null || Object.getOwnPropertyNames(proto).sort().join("\0") === object_proto_names;
}
/** @param {any} thing */
function get_type(thing) {
	return Object.prototype.toString.call(thing).slice(8, -1);
}
/** @param {any} thing */
function is_buffer(thing) {
	return typeof Buffer !== "undefined" && Buffer.isBuffer(thing);
}
/**
* Emit an array whose storage is not proportional to its declared length.
* Touching and deleting the largest valid index forces dictionary elements
* before setting the length; assigning .length on [] can still eagerly allocate.
* @param {number} length
*/
function stringify_sparse_array(length) {
	return `(function(a){a[${MAX_ARRAY_INDEX}]=0;delete a[${MAX_ARRAY_INDEX}];a.length=${length};return a}([]))`;
}
/** Returns the compact JavaScript identifier at `index`. @param {number} index */
function get_name(index) {
	let name = "";
	do {
		name = name_chars[index % 54] + name;
		index = ~~(index / 54) - 1;
	} while (index >= 0);
	return reserved_names.test(name) ? `${name}0` : name;
}
var needs_escape = /["<\\\u0000-\u001f\u2028\u2029]/;
var surrogate = /[\ud800-\udfff]/;
/** @type {(str: string) => boolean} */
var is_well_formed = typeof String.prototype.isWellFormed === "function" ? (str) => str.isWellFormed() : (str) => !surrogate.test(str);
var json_leaves_raw = /[<\u2028\u2029]/g;
/** @type {Record<string, string>} */
var raw_escapes = {
	"<": "\\u003C",
	"\u2028": "\\u2028",
	"\u2029": "\\u2029"
};
/** @param {string} char */
function escape_raw(char) {
	return raw_escapes[char];
}
/** @param {string} str */
function stringify_string(str) {
	if (!needs_escape.test(str) && is_well_formed(str)) return `"${str}"`;
	return JSON.stringify(str).replace(json_leaves_raw, escape_raw);
}
/** @param {Record<string | symbol, any>} object */
function enumerable_symbols(object) {
	const symbols = Object.getOwnPropertySymbols(object);
	return symbols.length === 0 ? symbols : symbols.filter((symbol) => Object.getOwnPropertyDescriptor(object, symbol)?.enumerable);
}
var is_identifier = /^[a-zA-Z_$][a-zA-Z_$0-9]*$/;
/** @param {string} key */
function stringify_key(key) {
	return is_identifier.test(key) ? "." + key : "[" + JSON.stringify(key) + "]";
}
/** @param {number} n */
function is_valid_array_index(n) {
	if (!Number.isInteger(n)) return false;
	if (n < 0) return false;
	if (n > MAX_ARRAY_INDEX) return false;
	return true;
}
/** @param {string} s */
function is_valid_array_index_string(s) {
	if (s.length === 0) return false;
	if (s.length > 1 && s.charCodeAt(0) === 48) return false;
	for (let i = 0; i < s.length; i++) {
		const c = s.charCodeAt(i);
		if (c < 48 || c > 57) return false;
	}
	return is_valid_array_index(+s);
}
/**
* Returns the length of the leading run of valid array indices in `keys`.
* @param {readonly string[]} keys
*/
function array_index_cut(keys) {
	for (var i = keys.length - 1; i >= 0; i--) if (is_valid_array_index_string(keys[i])) break;
	return i + 1;
}
/**
* Finds the populated indices of an array.
* @param {unknown[]} array
*/
function valid_array_indices(array) {
	const keys = Object.keys(array);
	keys.length = array_index_cut(keys);
	return keys;
}
// .s01e03-render/node_modules/devalue/src/uneval.js
/**
* @import { UnevalReplacer } from './types.js';
*/
var unsafe_chars = /[<\b\f\n\r\t\0\u2028\u2029]/g;
var MIN_STRING_LENGTH = 128;
/**
* Turn a value into the JavaScript that creates an equivalent value
* @param {any} value
* @param {UnevalReplacer} [replacer]
*/
function uneval(value, replacer) {
	/** @type {Map<any, string>} */
	const names = /* @__PURE__ */ new Map();
	const reserved = /* @__PURE__ */ new Set();
	const templates = /* @__PURE__ */ new Set();
	const seen = /* @__PURE__ */ new Set();
	/** @type {any[]} */
	const keys = [];
	/** @type {Map<any, JavaScriptSource>} */
	const custom = /* @__PURE__ */ new Map();
	/**
	* @param {string} message
	* @param {any} thing
	* @returns {never}
	*/
	function error(message, thing) {
		throw new DevalueError(message, format_path(keys, (key) => is_primitive(key) ? stringify_primitive(key) : "..."), thing, value);
	}
	/** @type {Map<string | bigint, number> | undefined} */
	let primitive_counts;
	/** @type {Map<string | bigint, string> | undefined} */
	let primitives;
	/** @param {any} thing */
	function stringify_cached_primitive(thing) {
		if (typeof thing === "string" && thing.length >= MIN_STRING_LENGTH || typeof thing === "bigint") {
			primitives ??= /* @__PURE__ */ new Map();
			let literal = primitives.get(thing);
			if (literal === void 0) {
				literal = stringify_primitive(thing);
				primitives.set(thing, literal);
			}
			return literal;
		}
		return stringify_primitive(thing);
	}
	/** @param {any} thing */
	function walk(thing) {
		if (!is_primitive(thing)) {
			if (seen.has(thing)) {
				if (!names.has(thing)) names.set(thing, "");
				return;
			}
			seen.add(thing);
			if (replacer) {
				const fragment = replacer(thing, js);
				if (fragment) {
					const source = JavaScriptSource.from(fragment);
					custom.set(thing, source);
					source.visit(walk, reserved, templates);
					return;
				}
				if (fragment !== void 0 && fragment !== null && fragment !== false) throw new TypeError("Invalid uneval replacer result");
			}
			if (typeof thing === "function") error(`Cannot stringify a function`, thing);
			switch (get_type(thing)) {
				case "BigInt":
				case "String":
					walk(thing.valueOf());
					return;
				case "Number":
				case "Boolean":
				case "Date":
				case "RegExp":
				case "URL":
				case "URLSearchParams": return;
				case "Array":
					for (const i of valid_array_indices(thing)) {
						keys.push(+i);
						walk(thing[i]);
						keys.pop();
					}
					break;
				case "Set":
					for (const value of thing) walk(value);
					break;
				case "Map":
					for (const [key, value] of thing) {
						keys.push(MAP_KEY, key);
						walk(key);
						walk(value);
						keys.pop();
						keys.pop();
					}
					break;
				case "Int8Array":
				case "Uint8Array":
				case "Uint8ClampedArray":
				case "Int16Array":
				case "Uint16Array":
				case "Float16Array":
				case "Int32Array":
				case "Uint32Array":
				case "Float32Array":
				case "Float64Array":
				case "BigInt64Array":
				case "BigUint64Array":
				case "DataView":
					if (!is_buffer(thing)) walk(thing.buffer);
					return;
				case "ArrayBuffer": return;
				case "Temporal.Duration":
				case "Temporal.Instant":
				case "Temporal.PlainDate":
				case "Temporal.PlainTime":
				case "Temporal.PlainDateTime":
				case "Temporal.PlainMonthDay":
				case "Temporal.PlainYearMonth":
				case "Temporal.ZonedDateTime": return;
				default:
					if (!is_plain_object(thing)) error(`Cannot stringify arbitrary non-POJOs`, thing);
					if (enumerable_symbols(thing).length > 0) error(`Cannot stringify POJOs with symbolic keys`, thing);
					for (const key of Object.keys(thing)) {
						if (key === "__proto__") error(`Cannot stringify objects with __proto__ keys`, thing);
						keys.push(key);
						walk(thing[key]);
						keys.pop();
					}
			}
		} else if (typeof thing === "symbol") error(`Cannot stringify a Symbol primitive`, thing);
		else if (typeof thing === "string" && thing.length >= MIN_STRING_LENGTH || typeof thing === "bigint") {
			primitive_counts ??= /* @__PURE__ */ new Map();
			primitive_counts.set(thing, (primitive_counts.get(thing) || 0) + 1);
		}
	}
	walk(value);
	let name_index = 0;
	function next_name() {
		let name;
		do
			name = get_name(name_index++);
		while (reserved.has(name));
		return name;
	}
	for (const thing of names.keys()) names.set(thing, next_name());
	if (primitive_counts) for (const [thing, count] of primitive_counts) {
		if (count < 2) continue;
		const name = next_name();
		const length = stringify_cached_primitive(thing).length;
		if (length * count > length + (count + 1) * name.length + 40) names.set(thing, name);
	}
	seen.clear();
	const inlining = custom.size > 0 ? /* @__PURE__ */ new Set() : null;
	/** @type {Map<any, () => void>} */
	const initializers = /* @__PURE__ */ new Map();
	/** @type {string[]} */
	const statements = [];
	/**
	* @param {any} thing
	* @returns {string}
	*/
	function stringify(thing) {
		const name = names.get(thing);
		if (name) {
			if (!seen.has(thing)) {
				if (is_primitive(thing)) {
					seen.add(thing);
					statements.push(`let ${name}=${stringify_cached_primitive(thing)}`);
					return name;
				}
				const type = custom.has(thing) ? null : get_type(thing);
				switch (type) {
					case "Object":
						seen.add(thing);
						statements.push(`let ${name}=${Object.getPrototypeOf(thing) === null ? "Object.create(null)" : "{}"}`);
						Object.keys(thing).forEach((key) => {
							statements.push(`${name}${safe_prop(key)}=${stringify(thing[key])}`);
						});
						break;
					case "Array": {
						seen.add(thing);
						const indices = valid_array_indices(thing);
						const array = thing.length > 32 + 2 * indices.length ? stringify_sparse_array(thing.length) : `Array(${thing.length})`;
						statements.push(`let ${name}=${array}`);
						for (const i of indices) statements.push(`${name}[${i}]=${stringify(thing[i])}`);
						break;
					}
					case "Set":
					case "Map": {
						seen.add(thing);
						/** @type {string[]} */
						const entries = [];
						let initialized = false;
						let statement_index = -1;
						const initialize = () => {
							if (initialized) return;
							initialized = true;
							initializers.delete(thing);
							statements.push(`let ${name}=new ${type}${entries.length ? `([${entries.join(",")}])` : ""}`);
						};
						initializers.set(thing, initialize);
						for (const entry of thing) {
							const args = type === "Map" ? `${stringify(entry[0])},${stringify(entry[1])}` : stringify(entry);
							if (!initialized) entries.push(type === "Map" ? `[${args}]` : args);
							else {
								const call = `.${type === "Map" ? "set" : "add"}(${args})`;
								if (statement_index === statements.length - 1) statements[statement_index] += call;
								else statement_index = statements.push(name + call) - 1;
							}
						}
						initialize();
						break;
					}
					default:
						const str = actually_stringify(thing);
						if (!seen.has(thing)) statements.push(`let ${name}=${str}`);
						seen.add(thing);
				}
			} else initializers.get(thing)?.();
			return name;
		}
		if (is_primitive(thing)) return stringify_cached_primitive(thing);
		if (inlining === null) return actually_stringify(thing);
		if (inlining.has(thing)) {
			names.set(thing, next_name());
			return stringify(thing);
		}
		inlining.add(thing);
		const str = actually_stringify(thing);
		inlining.delete(thing);
		return names.get(thing) || str;
	}
	/**
	* @param {any} thing
	* @returns {string}
	*/
	function actually_stringify(thing) {
		const source = custom.get(thing);
		if (source) return source.render(stringify);
		const type = get_type(thing);
		switch (type) {
			case "Number":
			case "String":
			case "Boolean":
			case "BigInt": return `Object(${stringify(thing.valueOf())})`;
			case "RegExp":
				const { source, flags } = thing;
				return flags ? `new RegExp(${stringify_string(source)},"${flags}")` : `new RegExp(${stringify_string(source)})`;
			case "Date": return `new Date(${thing.getTime()})`;
			case "URL": return `new URL(${stringify_string(thing.toString())})`;
			case "URLSearchParams": return `new URLSearchParams(${stringify_string(thing.toString())})`;
			case "Array": {
				let has_holes = false;
				let result = "[";
				for (let i = 0; i < thing.length; i += 1) {
					if (i > 0) result += ",";
					if (Object.hasOwn(thing, i)) result += stringify(thing[i]);
					else if (!has_holes) {
						const populated_keys = valid_array_indices(thing);
						const population = populated_keys.length;
						const d = String(thing.length).length;
						const array = stringify_sparse_array(thing.length);
						if (thing.length + 2 > array.length + 18 + population * (d + 2)) return `Object.assign(${array},{${populated_keys.map((k) => `${k}:${stringify(thing[k])}`).join(",")}})`;
						has_holes = true;
					}
				}
				const tail = thing.length === 0 || Object.hasOwn(thing, thing.length - 1) ? "" : ",";
				return result + tail + "]";
			}
			case "Set": return `new Set([${Array.from(thing, stringify).join(",")}])`;
			case "Map": return `new Map([${Array.from(thing, ([k, v]) => `[${stringify(k)},${stringify(v)}]`).join(",")}])`;
			case "Int8Array":
			case "Uint8Array":
			case "Uint8ClampedArray":
			case "Int16Array":
			case "Uint16Array":
			case "Float16Array":
			case "Int32Array":
			case "Uint32Array":
			case "Float32Array":
			case "Float64Array":
			case "BigInt64Array":
			case "BigUint64Array": {
				if (is_buffer(thing)) thing = new Uint8Array(thing);
				if (thing.buffer.byteLength % thing.BYTES_PER_ELEMENT !== 0) return `new ${type}(${stringify(thing.buffer)},${thing.byteOffset},${thing.length})`;
				let str = `new ${type}`;
				if (!names.has(thing.buffer)) str += `([${stringify_typed_array_elements(type, thing.buffer)}])`;
				else str += `(${stringify(thing.buffer)})`;
				if (thing.byteLength !== thing.buffer.byteLength) {
					const start = thing.byteOffset / thing.BYTES_PER_ELEMENT;
					const end = start + thing.length;
					str += `.subarray(${start},${end})`;
				}
				return str;
			}
			case "DataView": {
				let str = `new DataView`;
				if (!names.has(thing.buffer)) str += `(new Uint8Array([${new Uint8Array(thing.buffer)}]).buffer`;
				else str += `(${stringify(thing.buffer)}`;
				if (thing.byteLength !== thing.buffer.byteLength) str += `,${thing.byteOffset},${thing.byteLength}`;
				return str + ")";
			}
			case "ArrayBuffer": return `new Uint8Array([${new Uint8Array(thing).toString()}]).buffer`;
			case "Temporal.Duration":
			case "Temporal.Instant":
			case "Temporal.PlainDate":
			case "Temporal.PlainTime":
			case "Temporal.PlainDateTime":
			case "Temporal.PlainMonthDay":
			case "Temporal.PlainYearMonth":
			case "Temporal.ZonedDateTime": return `${type}.from(${stringify_string(thing.toString())})`;
			default:
				const keys = Object.keys(thing);
				const obj = keys.map((key) => `${safe_key(key)}:${stringify(thing[key])}`).join(",");
				if (Object.getPrototypeOf(thing) === null) return keys.length > 0 ? `{${obj},__proto__:null}` : `{__proto__:null}`;
				return `{${obj}}`;
		}
	}
	const str = stringify(value);
	if (statements.length === 0) return str;
	return `(function(){${statements.join(";")};return ${str}}())`;
}
/**
* Serialize the elements of `buffer`, read as `type`, as a comma-separated list.
* The view is created from `type` rather than from the serialized value's own
* constructor, which may be a subclass like Node's `Buffer` whose `toString`
* decodes the bytes instead of listing them.
* `BigInt64Array`/`BigUint64Array` elements are bigints and must be written
* with an `n` suffix, otherwise the emitted `new BigInt64Array([...])` throws.
* @param {string} type
* @param {ArrayBufferLike} buffer
*/
function stringify_typed_array_elements(type, buffer) {
	const array = new globalThis[type](buffer);
	if (type === "BigInt64Array" || type === "BigUint64Array") return Array.from(array, (element) => `${element}n`).join(",");
	if (array instanceof Float32Array || array instanceof Float64Array || typeof Float16Array !== "undefined" && array instanceof Float16Array) return Array.from(array, (element) => Object.is(element, -0) ? "-0" : `${element}`).join(",");
	return array.toString();
}
/** @param {string} c */
function escape_unsafe_char(c) {
	return escaped[c] || c;
}
/** @param {string} str */
function escape_unsafe_chars(str) {
	return str.replace(unsafe_chars, escape_unsafe_char);
}
/** @param {string} key */
function safe_key(key) {
	return /^[_$a-zA-Z][_$a-zA-Z0-9]*$/.test(key) ? key : escape_unsafe_chars(JSON.stringify(key));
}
/** @param {string} key */
function safe_prop(key) {
	return /^[_$a-zA-Z][_$a-zA-Z0-9]*$/.test(key) ? `.${key}` : `[${escape_unsafe_chars(JSON.stringify(key))}]`;
}
/** @param {any} thing */
function stringify_primitive(thing) {
	const type = typeof thing;
	if (type === "string") return stringify_string(thing);
	if (thing === void 0) return "void 0";
	if (thing === 0 && 1 / thing < 0) return "-0";
	const str = String(thing);
	if (type === "number") return str.replace(/^(-)?0\./, "$1.");
	if (type === "bigint") return thing + "n";
	return str;
}
// .s01e03-render/node_modules/svelte/src/internal/server/renderer.js
/** @import { Component } from 'svelte' */
/** @import { HydratableContext, SSRContext } from './types.js' */
/** @import { Csp, RenderOutput, SyncRenderOutput, Sha256Source } from '../../server/public.js' */
/** @import { MaybePromise } from '#shared' */
/** @typedef {'head' | 'body'} RendererType */
/** @typedef {{ [key in RendererType]: string }} AccumulatedContent */
/**
* @typedef {string | Renderer} RendererItem
*/
var RenderResult = class {
	/** @type {() => AccumulatedContent} */
	#render;
	/** @type {() => Promise<AccumulatedContent & { hashes: { script: Sha256Source[] } }>} */
	#render_async;
	/** @type {AccumulatedContent | undefined} */
	#sync;
	/** @type {{ script: '' }} */
	#hashes = { script: "" };
	/** @type {Promise<AccumulatedContent & { hashes: { script: Sha256Source[] } }> | undefined} */
	#promise;
	/**
	* @param {() => AccumulatedContent} render
	* @param {() => Promise<AccumulatedContent & { hashes: { script: Sha256Source[] } }>} render_async
	*/
	constructor(render, render_async) {
		this.#render = render;
		this.#render_async = render_async;
	}
	#get() {
		return this.#sync ??= this.#render();
	}
	get html() {
		return this.#get().body;
	}
	get head() {
		return this.#get().head;
	}
	get body() {
		return this.#get().body;
	}
	get hashes() {
		return this.#hashes;
	}
	/**
	* This is not type-safe, but honestly it's the best I can do right now, and it's a straightforward function.
	*
	* @template TResult1
	* @template [TResult2=never]
	* @param {(value: SyncRenderOutput) => TResult1} onfulfilled
	* @param {(reason: unknown) => TResult2} onrejected
	*/
	then(onfulfilled, onrejected) {
		{
			const result = this.#get();
			const user_result = onfulfilled({
				head: result.head,
				body: result.body,
				html: result.body,
				hashes: { script: [] }
			});
			return Promise.resolve(user_result);
		}
	}
};
/**
* Renderers are basically a tree of `string | Renderer`s, where each `Renderer` in the tree represents
* work that may or may not have completed. A renderer can be {@link collect}ed to aggregate the
* content from itself and all of its children, but this will throw if any of the children are
* performing asynchronous work. To asynchronously collect a renderer, just `await` it.
*
* The `string` values within a renderer are always associated with the {@link type} of that renderer. To switch types,
* call {@link child} with a different `type` argument.
*/
var Renderer = class Renderer {
	/**
	* The contents of the renderer.
	* @type {RendererItem[]}
	*/
	#out = [];
	/**
	* Any `onDestroy` callbacks registered during execution of this renderer.
	* @type {(() => void)[] | undefined}
	*/
	#on_destroy = void 0;
	/**
	* Whether this renderer is a component body.
	* @type {boolean}
	*/
	#is_component_body = false;
	/** @type {boolean} */
	#is_title = false;
	/**
	* If set, this renderer is an error boundary. When async collection
	* of the children fails, the failed snippet is rendered instead.
	* @type {{
	* 	failed: (renderer: Renderer, error: unknown, reset: () => void) => void;
	* 	transformError: (error: unknown) => unknown;
	* 	context: SSRContext | null;
	* } | null}
	*/
	#boundary = null;
	/**
	* The type of string content that this renderer is accumulating.
	* @type {RendererType}
	*/
	type;
	/** @type {Renderer | undefined} */
	#parent;
	/**
	* Asynchronous work associated with this renderer
	* @type {Promise<void> | undefined}
	*/
	promise = void 0;
	/**
	* State which is associated with the content tree as a whole.
	* It will be re-exposed, uncopied, on all children.
	* @type {SSRState}
	* @readonly
	*/
	global;
	/**
	* State that is local to the branch it is declared in.
	* It will be shallow-copied to all children.
	*
	* @type {{ select_value: any, multiple: boolean }}
	*/
	local;
	/**
	* @param {SSRState} global
	* @param {Renderer | undefined} [parent]
	*/
	constructor(global, parent) {
		this.#parent = parent;
		this.global = global;
		this.local = parent ? { ...parent.local } : {
			select_value: void 0,
			multiple: false
		};
		this.type = parent ? parent.type : "body";
	}
	/**
	* @param {(renderer: Renderer) => void} fn
	*/
	head(fn) {
		const head = new Renderer(this.global, this);
		head.type = "head";
		this.#out.push(head);
		head.child(fn);
	}
	/**
	* @param {Array<Promise<void>>} blockers
	* @param {(renderer: Renderer) => void} fn
	*/
	async_block(blockers, fn) {
		this.#out.push(BLOCK_OPEN);
		this.async(blockers, fn);
		this.#out.push(BLOCK_CLOSE);
	}
	/**
	* @param {Array<Promise<void>>} blockers
	* @param {(renderer: Renderer) => void} fn
	*/
	async(blockers, fn) {
		let callback = fn;
		if (blockers.length > 0) {
			const context = ssr_context;
			callback = (renderer) => {
				return Promise.all(blockers).then(() => with_ssr_context(context, () => fn(renderer)));
			};
		}
		this.child(callback);
	}
	/**
	* @param {Array<() => void>} thunks
	*/
	run(thunks) {
		const context = ssr_context;
		let promise = Promise.resolve(with_ssr_context(context, thunks[0]));
		const promises = [promise];
		if (context !== null && (thunks.length > 1 || context.r === this && this.#is_component_body)) context.i = true;
		for (const fn of thunks.slice(1)) {
			promise = promise.then(() => with_ssr_context(context, fn));
			promises.push(promise);
		}
		promise.catch(noop);
		this.promise = this.global.track(promise);
		return promises;
	}
	/**
	* @param {(renderer: Renderer) => MaybePromise<void>} fn
	*/
	child_block(fn) {
		this.#out.push(BLOCK_OPEN);
		this.child(fn);
		this.#out.push(BLOCK_CLOSE);
	}
	/**
	* Create a child renderer. The child renderer inherits the state from the parent,
	* but has its own content.
	* @param {(renderer: Renderer) => MaybePromise<void>} fn
	*/
	child(fn) {
		const child = new Renderer(this.global, this);
		this.#out.push(child);
		const parent = ssr_context;
		const result = with_ssr_context({
			...ssr_context,
			p: parent,
			c: null,
			r: child,
			i: ssr_context?.i ?? false
		}, () => fn(child));
		if (result instanceof Promise) {
			result.catch(noop);
			if (child.global.mode === "sync") await_invalid();
			child.promise = child.global.track(result);
		}
		return child;
	}
	/**
	* Render children inside an error boundary. If the children throw and the API-level
	* `transformError` transform handles the error (doesn't re-throw), the `failed` snippet is
	* rendered instead. Otherwise the error propagates.
	*
	* @param {{ failed?: (renderer: Renderer, error: unknown, reset: () => void) => void }} props
	* @param {(renderer: Renderer) => MaybePromise<void>} children_fn
	*/
	boundary(props, children_fn) {
		const child = new Renderer(this.global, this);
		this.#out.push(child);
		const parent_context = ssr_context;
		if (props.failed) child.#boundary = {
			failed: props.failed,
			transformError: this.global.transformError,
			context: parent_context
		};
		try {
			const result = with_ssr_context({
				...ssr_context,
				p: parent_context,
				c: null,
				r: child,
				i: ssr_context?.i ?? false
			}, () => children_fn(child));
			if (result instanceof Promise) {
				if (child.global.mode === "sync") await_invalid();
				result.catch(noop);
				child.promise = child.global.track(result);
			}
		} catch (error) {
			const failed_snippet = props.failed;
			if (!failed_snippet) throw error;
			const result = with_ssr_context(parent_context, () => this.global.transformError(error));
			child.#out.length = 0;
			child.#boundary = null;
			if (result instanceof Promise) {
				if (this.global.mode === "sync") await_invalid();
				child.promise = child.global.track(
					/** @type {Promise<unknown>} */
					result.then((transformed) => {
						with_ssr_context(parent_context, () => {
							child.#out.push(Renderer.#serialize_failed_boundary(transformed));
							failed_snippet(child, transformed, noop);
							child.#out.push(BLOCK_CLOSE);
						});
					})
				);
				child.promise.catch(noop);
			} else with_ssr_context(parent_context, () => {
				child.#out.push(Renderer.#serialize_failed_boundary(result));
				failed_snippet(child, result, noop);
				child.#out.push(BLOCK_CLOSE);
			});
		}
	}
	/**
	* Create a component renderer. The component renderer inherits the state from the parent,
	* but has its own content. It is treated as an ordering boundary for ondestroy callbacks.
	* @param {(renderer: Renderer) => MaybePromise<void>} fn
	* @param {Function} [component_fn]
	* @returns {void}
	*/
	component(fn, component_fn) {
		push(component_fn);
		this.child((renderer) => {
			renderer.#is_component_body = true;
			return fn(renderer);
		});
		pop();
	}
	/**
	* @param {Record<string, any>} attrs
	* @param {(renderer: Renderer) => void} fn
	* @param {string | undefined} [css_hash]
	* @param {Record<string, boolean> | undefined} [classes]
	* @param {Record<string, string> | undefined} [styles]
	* @param {number | undefined} [flags]
	* @param {boolean | undefined} [is_rich]
	* @returns {void}
	*/
	select(attrs, fn, css_hash, classes, styles, flags, is_rich) {
		const { value, defaultValue, ...select_attrs } = attrs;
		if (select_attrs.multiple === "") select_attrs.multiple = true;
		this.push(`<select${attributes(select_attrs, css_hash, classes, styles, flags)}>`);
		this.child((renderer) => {
			renderer.local.select_value = value === void 0 ? defaultValue : value;
			renderer.local.multiple = !!select_attrs.multiple;
			fn(renderer);
		});
		this.push(`${is_rich ? EMPTY_COMMENT : ""}</select>`);
	}
	/**
	* @param {Record<string, any>} attrs
	* @param {string | number | boolean | ((renderer: Renderer) => void)} body
	* @param {string | undefined} [css_hash]
	* @param {Record<string, boolean> | undefined} [classes]
	* @param {Record<string, string> | undefined} [styles]
	* @param {number | undefined} [flags]
	* @param {boolean | undefined} [is_rich]
	*/
	option(attrs, body, css_hash, classes, styles, flags, is_rich) {
		this.#out.push(`<option${attributes(attrs, css_hash, classes, styles, flags)}`);
		/**
		* @param {Renderer} renderer
		* @param {any} value
		* @param {{ head?: string, body: any }} content
		*/
		const close = (renderer, value, { head, body }) => {
			if (has_own_property.call(attrs, "value")) value = attrs.value;
			var select_value = this.local.select_value;
			if (this.local.multiple && is_array(select_value) ? select_value.includes(value) : value === select_value) renderer.#out.push(" selected=\"\"");
			renderer.#out.push(`>${body}${is_rich ? EMPTY_COMMENT : ""}</option>`);
			if (head) renderer.head((child) => child.push(head));
		};
		if (typeof body === "function") this.child((renderer) => {
			const r = new Renderer(this.global, this);
			body(r);
			if (this.global.mode === "async") return r.#collect_content_async().then((content) => {
				close(renderer, content.body.replaceAll("<!---->", ""), content);
			});
			else {
				const content = r.#collect_content();
				close(renderer, content.body.replaceAll("<!---->", ""), content);
			}
		});
		else close(this, body, { body: escape_html(body) });
	}
	/**
	* @param {(renderer: Renderer) => void} fn
	*/
	title(fn) {
		const title = new Renderer(this.global, this);
		title.type = "head";
		title.#is_title = true;
		this.#out.push(title);
		title.child(fn);
	}
	/**
	* @param {string | (() => Promise<string>)} content
	*/
	push(content) {
		if (typeof content === "function") this.child(async (renderer) => renderer.push(await content()));
		else this.#out.push(content);
	}
	/**
	* @param {() => void} fn
	*/
	on_destroy(fn) {
		(this.#on_destroy ??= []).push(fn);
	}
	/**
	* @deprecated this is needed for legacy component bindings
	*/
	copy() {
		const copy = new Renderer(this.global, this.#parent);
		copy.type = this.type;
		copy.#is_title = this.#is_title;
		copy.#out = this.#out.map((item) => item instanceof Renderer ? item.copy() : item);
		copy.promise = this.promise;
		return copy;
	}
	/**
	* @param {Renderer} other
	* @deprecated this is needed for legacy component bindings
	*/
	subsume(other) {
		if (this.global.mode !== other.global.mode) throw new Error("invariant: A renderer cannot switch modes. If you're seeing this, there's a compiler bug. File an issue!");
		this.local = other.local;
		this.#out = other.#out.map((item, i) => {
			const current = this.#out[i];
			if (current instanceof Renderer && item instanceof Renderer) {
				current.subsume(item);
				return current;
			}
			return item;
		});
		this.promise = other.promise;
		this.type = other.type;
		this.#is_title = other.#is_title;
	}
	get length() {
		return this.#out.length;
	}
	/**
	* Creates the hydration comment that marks the start of a failed boundary.
	* The error is JSON-serialized and embedded inside an HTML comment for the client
	* to parse during hydration. The JSON is escaped to prevent `-->` or `<!--` sequences
	* from breaking out of the comment (XSS). Uses unicode escapes which `JSON.parse()`
	* handles transparently.
	* @param {unknown} error
	* @returns {string}
	*/
	static #serialize_failed_boundary(error) {
		return `<!--[?${JSON.stringify(error).replace(/>/g, "\\u003e").replace(/</g, "\\u003c")}-->`;
	}
	/**
	* Only available on the server and when compiling with the `server` option.
	* Takes a component and returns an object with `body` and `head` properties on it, which you can use to populate the HTML when server-rendering your app.
	* @template {Record<string, any>} Props
	* @param {Component<Props>} component
	* @param {{ props?: Omit<Props, '$$slots' | '$$events'>; context?: Map<any, any>; idPrefix?: string; csp?: Csp }} [options]
	* @returns {RenderOutput}
	*/
	static render(component, options = {}) {
		return new RenderResult(() => Renderer.#render(component, options), () => init_render_context().then(() => with_render_context(() => Renderer.#render_async(component, options))));
	}
	/**
	* runs onDestroy callbacks deepest component first, each with its child renderers in document order
	* only call once the content has been collected
	* @param {boolean} suppress_errors so callback errors on a failed render do not mask the render error
	*/
	#run_on_destroy(suppress_errors) {
		let first_error;
		let has_error = false;
		/**
		* @param {Renderer} renderer
		* @param {Array<() => void>} callbacks callbacks of the enclosing component
		*/
		const visit = (renderer, callbacks) => {
			if (renderer.#is_component_body) callbacks = [];
			if (renderer.#on_destroy) push_array(callbacks, renderer.#on_destroy);
			for (const child of renderer.#out) if (child instanceof Renderer) visit(child, callbacks);
			if (!renderer.#is_component_body) return;
			for (const cleanup of callbacks) try {
				cleanup();
			} catch (error) {
				if (!suppress_errors && !has_error) {
					first_error = error;
					has_error = true;
				}
			}
		};
		visit(this, []);
		if (has_error) throw first_error;
	}
	/**
	* @param {'sync' | 'async'} mode
	* @param {{ idPrefix?: string; csp?: Csp; transformError?: (error: unknown) => unknown }} options
	* @returns {Renderer}
	*/
	static #create(mode, options) {
		if (options.idPrefix?.includes("--")) invalid_id_prefix();
		return new Renderer(new SSRState(mode, options.idPrefix ? options.idPrefix + "-" : "", options.csp, options.transformError));
	}
	/**
	* Render a component. Throws if any of the children are performing asynchronous work.
	*
	* @template {Record<string, any>} Props
	* @param {Component<Props>} component
	* @param {{ props?: Omit<Props, '$$slots' | '$$events'>; context?: Map<any, any>; idPrefix?: string }} options
	* @returns {AccumulatedContent}
	*/
	static #render(component, options) {
		var previous_context = ssr_context;
		const renderer = Renderer.#create("sync", options);
		/** @type {AccumulatedContent | undefined} */
		let result;
		let render_error;
		let failed = false;
		try {
			try {
				Renderer.#open_render(renderer, component, options);
				result = Renderer.#close_render(renderer.#collect_content(), renderer);
			} catch (error) {
				render_error = error;
				failed = true;
			}
			renderer.#run_on_destroy(failed);
			if (failed) throw render_error;
			return result;
		} finally {
			renderer.global.abort();
			set_ssr_context(previous_context);
		}
	}
	/**
	* Render a component.
	*
	* @template {Record<string, any>} Props
	* @param {Component<Props>} component
	* @param {{ props?: Omit<Props, '$$slots' | '$$events'>; context?: Map<any, any>; idPrefix?: string; csp?: Csp }} options
	* @returns {Promise<AccumulatedContent & { hashes: { script: Sha256Source[] } }>}
	*/
	static async #render_async(component, options) {
		const previous_context = ssr_context;
		const renderer = Renderer.#create("async", options);
		/** @type {(AccumulatedContent & { hashes: { script: Sha256Source[] } }) | undefined} */
		let result;
		let render_error;
		let failed = false;
		try {
			try {
				Renderer.#open_render(renderer, component, options);
				const content = await renderer.#collect_content_async();
				const hydratables = await renderer.#collect_hydratables();
				if (hydratables !== null) content.head = hydratables + content.head;
				result = Renderer.#close_render(content, renderer);
			} catch (error) {
				render_error = error;
				failed = true;
				renderer.global.abort();
				await renderer.global.settle();
			}
			renderer.#run_on_destroy(failed);
			if (failed) throw render_error;
			return result;
		} finally {
			set_ssr_context(previous_context);
			renderer.global.abort();
		}
	}
	/**
	* Collect all of the code from the `out` array and return it as a string, or a promise resolving to a string.
	* @param {AccumulatedContent} content
	* @returns {AccumulatedContent}
	*/
	#collect_content(content = {
		head: "",
		body: ""
	}) {
		for (const item of this.#out) if (typeof item === "string") content[this.type] += item;
		else if (item.#is_title) this.global.title = item.#collect_content().head;
		else item.#collect_content(content);
		return content;
	}
	/**
	* Collect all of the code from the `out` array and return it as a string.
	* @param {AccumulatedContent} content
	* @returns {Promise<AccumulatedContent>}
	*/
	async #collect_content_async(content = {
		head: "",
		body: ""
	}) {
		await this.promise;
		for (const item of this.#out) if (typeof item === "string") content[this.type] += item;
		else if (item.#is_title) this.global.title = (await item.#collect_content_async()).head;
		else if (item.#boundary) {
			/** @type {AccumulatedContent} */
			const boundary_content = {
				head: "",
				body: ""
			};
			const title = this.global.title;
			try {
				await item.#collect_content_async(boundary_content);
				content.head += boundary_content.head;
				content.body += boundary_content.body;
			} catch (error) {
				this.global.title = title;
				const { context, failed, transformError } = item.#boundary;
				let transformed = await with_ssr_context(context, () => transformError(error));
				const failed_renderer = new Renderer(item.global, item);
				failed_renderer.type = item.type;
				with_ssr_context(context, () => {
					failed_renderer.#out.push(Renderer.#serialize_failed_boundary(transformed));
					failed(failed_renderer, transformed, noop);
					failed_renderer.#out.push(BLOCK_CLOSE);
				});
				await failed_renderer.#collect_content_async(content);
			}
		} else await item.#collect_content_async(content);
		return content;
	}
	async #collect_hydratables() {
		const ctx = get_render_context().hydratable;
		for (const [_, key] of ctx.unresolved_promises) unresolved_hydratable({
			key,
			stack: ctx.lookup.get(key)?.stack ?? "<missing stack trace>"
		});
		for (const comparison of ctx.comparisons) await comparison;
		return await this.#hydratable_block(ctx);
	}
	/**
	* @template {Record<string, any>} Props
	* @param {Renderer} renderer
	* @param {import('svelte').Component<Props>} component
	* @param {{ props?: Omit<Props, '$$slots' | '$$events'>; context?: Map<any, any>; idPrefix?: string; csp?: Csp; transformError?: (error: unknown) => unknown }} options
	* @returns {void}
	*/
	static #open_render(renderer, component, options) {
		var previous_context = ssr_context;
		try {
			set_ssr_context({
				p: null,
				c: options.context ?? null,
				r: renderer,
				i: false
			});
			renderer.push(BLOCK_OPEN);
			component(renderer, options.props ?? {});
			renderer.push(BLOCK_CLOSE);
		} finally {
			set_ssr_context(previous_context);
		}
	}
	/**
	* @param {AccumulatedContent} content
	* @param {Renderer} renderer
	* @returns {AccumulatedContent & { hashes: { script: Sha256Source[] } }}
	*/
	static #close_render(content, renderer) {
		let head = content.head + renderer.global.title;
		let body = content.body;
		for (const { hash, code } of renderer.global.css) head += `<style id="${hash}">${code}</style>`;
		return {
			head,
			body,
			hashes: { script: renderer.global.csp.script_hashes }
		};
	}
	/**
	* @param {HydratableContext} ctx
	*/
	async #hydratable_block(ctx) {
		if (ctx.lookup.size === 0) return null;
		let entries = [];
		let has_promises = false;
		for (const [k, v] of ctx.lookup) {
			if (v.promises) {
				has_promises = true;
				for (const p of v.promises) await p;
			}
			entries.push(`[${uneval(k)},${v.serialized}]`);
		}
		let prelude = `const h = (window.__svelte ??= {}).h ??= new Map();`;
		if (has_promises) prelude = `const r = (v) => Promise.resolve(v);
				${prelude}`;
		const body = `
			{
				${prelude}

				for (const [k, v] of [
					${entries.join(",\n					")}
				]) {
					h.set(k, v);
				}
			}
		`;
		let csp_attr = "";
		if (this.global.csp.nonce) csp_attr = ` nonce="${this.global.csp.nonce}"`;
		else if (this.global.csp.hash) {
			const hash = await sha256(body);
			this.global.csp.script_hashes.push(`sha256-${hash}`);
		}
		return `\n\t\t<script${csp_attr}>${body}<\/script>`;
	}
};
var SSRState = class {
	/** @readonly @type {Csp & { script_hashes: Sha256Source[] }} */
	csp;
	/** @readonly @type {'sync' | 'async'} */
	mode;
	/** @readonly @type {() => string} */
	uid;
	/** @readonly @type {Set<{ hash: string; code: string }>} */
	css = /* @__PURE__ */ new Set();
	/** set while collecting so the last title in document order wins */
	title = "";
	/** @type {Set<Promise<unknown>>} */
	#pending = /* @__PURE__ */ new Set();
	/** @type {AbortController | null} */
	#controller = null;
	#aborted = false;
	/**
	* `transformError` passed to `render`. Called when an error boundary catches an error.
	* Throws by default if unset in `render`.
	* @type {(error: unknown) => unknown}
	*/
	transformError;
	/**
	* @param {'sync' | 'async'} mode
	* @param {string} id_prefix
	* @param {Csp} csp
	* @param {((error: unknown) => unknown) | undefined} [transformError]
	*/
	constructor(mode, id_prefix = "", csp = { hash: false }, transformError) {
		this.mode = mode;
		this.csp = {
			...csp,
			script_hashes: []
		};
		this.transformError = transformError ?? ((error) => {
			throw error;
		});
		let uid = 1;
		this.uid = () => `${id_prefix}s${uid++}`;
	}
	/**
	* @template T
	* @param {Promise<T>} promise
	* @returns {Promise<T>}
	*/
	track(promise) {
		this.#pending.add(promise);
		promise.then(() => this.#pending.delete(promise), () => this.#pending.delete(promise));
		return promise;
	}
	async settle() {
		while (this.#pending.size > 0) await Promise.allSettled([...this.#pending]);
	}
	abort() {
		if (this.#aborted) return;
		this.#aborted = true;
		this.#controller?.abort(STALE_REACTION);
	}
	get_abort_signal() {
		const controller = this.#controller ??= new AbortController();
		if (this.#aborted) controller.abort(STALE_REACTION);
		return controller.signal;
	}
};
// .s01e03-render/node_modules/svelte/src/internal/server/index.js
var INVALID_ATTR_NAME_CHAR_REGEX = /[\s'">/=\u{FDD0}-\u{FDEF}\u{FFFE}\u{FFFF}\u{1FFFE}\u{1FFFF}\u{2FFFE}\u{2FFFF}\u{3FFFE}\u{3FFFF}\u{4FFFE}\u{4FFFF}\u{5FFFE}\u{5FFFF}\u{6FFFE}\u{6FFFF}\u{7FFFE}\u{7FFFF}\u{8FFFE}\u{8FFFF}\u{9FFFE}\u{9FFFF}\u{AFFFE}\u{AFFFF}\u{BFFFE}\u{BFFFF}\u{CFFFE}\u{CFFFF}\u{DFFFE}\u{DFFFF}\u{EFFFE}\u{EFFFF}\u{FFFFE}\u{FFFFF}\u{10FFFE}\u{10FFFF}]/u;
/**
* Only available on the server and when compiling with the `server` option.
* Takes a component and returns an object with `body` and `head` properties on it, which you can use to populate the HTML when server-rendering your app.
* @template {Record<string, any>} Props
* @param {Component<Props> | ComponentType<SvelteComponent<Props>>} component
* @param {{ props?: Omit<Props, '$$slots' | '$$events'>; context?: Map<any, any>; idPrefix?: string; csp?: Csp; transformError?: (error: unknown) => unknown }} [options]
* @returns {RenderOutput}
*/
function render(component, options = {}) {
	if (options.csp?.hash && options.csp.nonce) invalid_csp();
	return Renderer.render(component, options);
}
/**
* @param {string} hash
* @param {Renderer} renderer
* @param {(renderer: Renderer) => Promise<void> | void} fn
* @returns {void}
*/
function head(hash, renderer, fn) {
	renderer.head((renderer) => {
		renderer.push(`<!--${hash}-->`);
		renderer.child(fn);
		renderer.push(EMPTY_COMMENT);
	});
}
/**
* @param {Record<string, unknown>} attrs
* @param {string} [css_hash]
* @param {Record<string, boolean>} [classes]
* @param {Record<string, string>} [styles]
* @param {number} [flags]
* @returns {string}
*/
function attributes(attrs, css_hash, classes, styles, flags = 0) {
	if (styles) attrs.style = to_style(attrs.style, styles);
	if (attrs.class) attrs.class = clsx(attrs.class);
	if (css_hash || classes || attrs.class === "") attrs.class = to_class(attrs.class, css_hash, classes);
	let attr_str = "";
	let name;
	const is_html = (flags & 1) === 0;
	const lowercase = (flags & 2) === 0;
	const is_input = (flags & 4) !== 0;
	const names = Object.keys(attrs);
	outer: for (let i = 0; i < names.length; i++) {
		name = names[i];
		if (typeof attrs[name] === "function") continue;
		if (name[0] === "$" && name[1] === "$") continue;
		if (name === "" || INVALID_ATTR_NAME_CHAR_REGEX.test(name)) continue;
		var value = attrs[name];
		var lower = name.toLowerCase();
		if (lowercase) name = lower;
		if (lower.length > 2 && lower.startsWith("on")) continue;
		if (is_input) {
			if (name === "defaultvalue" || name === "defaultchecked") {
				name = name === "defaultvalue" ? "value" : "checked";
				if (name in attrs) continue;
				for (let j = 0; j < names.length; j++) if (names[j].toLowerCase() === name) continue outer;
			}
		}
		attr_str += attr(name, value, is_html && is_boolean_attribute(name));
	}
	return attr_str;
}
/**
* @param {unknown} value
* @returns {string}
*/
function stringify(value) {
	return typeof value === "string" ? value : value == null ? "" : value + "";
}
/**
* @param {any} value
* @param {string | undefined} [hash]
* @param {Record<string, boolean>} [directives]
*/
function attr_class(value, hash, directives) {
	var result = to_class(value, hash, directives);
	return result ? ` class="${escape_html(result, true)}"` : "";
}
/** @param {any} array_like_or_iterator */
function ensure_array_like(array_like_or_iterator) {
	if (array_like_or_iterator) return array_like_or_iterator.length !== void 0 ? array_like_or_iterator : Array.from(array_like_or_iterator);
	return [];
}
/**
* @template V
* @param {() => V} get_value
*/
function once(get_value) {
	let value = UNINITIALIZED;
	return () => {
		if (value === UNINITIALIZED) value = get_value();
		return value;
	};
}
/**
* @template T
* @param {()=>T} fn
* @returns {(new_value?: T) => (T | void)}
*/
function derived(fn) {
	const get_value = ssr_context === null ? fn : once(fn);
	/** @type {T | undefined} */
	let updated_value;
	return function(new_value) {
		if (arguments.length === 0) return updated_value ?? get_value();
		updated_value = new_value;
		return updated_value;
	};
}
// support-kb/src/lib/data/reports-4471.json
var reports_4471_default = /*#__PURE__*/ JSON.parse("[{\"id\":\"R-41200\",\"receivedAt\":\"2026-04-01T09:12:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Our 7 April reminder went out on 4 July. Is this a joke. It is not April Fools where we are.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:03:00+02:00\"},{\"id\":\"R-41201\",\"receivedAt\":\"2026-04-01T09:34:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"Sorry. 4 July went out on 7 April. I have been up since five.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:05:00+02:00\"},{\"id\":\"R-41202\",\"receivedAt\":\"2026-04-02T10:41:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"Invite says Tuesday 12 May. Calendar says Monday 11 May. My client turned up on the Monday. We had coffee.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:06:00+02:00\"},{\"id\":\"R-41203\",\"receivedAt\":\"2026-04-03T12:14:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"app\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Booked for 2 December. The invite says 12 February.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:09:00+02:00\"},{\"id\":\"R-41204\",\"receivedAt\":\"2026-04-04T21:55:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Dates mixed up\",\"body\":\"Invite says Thursday 10 December. We agreed Monday 12 October. Which one do I trust?\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:10:00+02:00\"},{\"id\":\"R-41205\",\"receivedAt\":\"2026-04-05T12:29:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Booking shows a different day\",\"body\":\"Customer booked 3 October and got an invite for 10 March. Please look at this.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:13:00+02:00\"},{\"id\":\"R-41206\",\"receivedAt\":\"2026-04-05T16:54:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Second time this month: 4 March turned into 3 April.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:15:00+02:00\"},{\"id\":\"R-41208\",\"receivedAt\":\"2026-04-06T14:52:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"email\",\"subject\":\"Dates mixed up\",\"body\":\"Booked for 2 March. The invite says 3 February.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:18:00+02:00\"},{\"id\":\"R-41209\",\"receivedAt\":\"2026-04-06T15:18:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"Every booking in June is one day off. Only June. Why only June.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:19:00+02:00\"},{\"id\":\"R-41210\",\"receivedAt\":\"2026-04-07T08:53:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"Second time this month: 12 April turned into 4 December.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:20:00+02:00\"},{\"id\":\"R-41211\",\"receivedAt\":\"2026-04-07T09:28:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"The reminder for 5 March arrived for 3 May.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:23:00+02:00\"},{\"id\":\"R-41212\",\"receivedAt\":\"2026-04-07T10:22:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"Every booking we make shows the wrong day. 8 December is now 12 August.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:25:00+02:00\"},{\"id\":\"R-41213\",\"receivedAt\":\"2026-04-07T17:14:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Monday 1 June showed as Tuesday 6 January. I moved it myself.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:27:00+02:00\"},{\"id\":\"R-41214\",\"receivedAt\":\"2026-04-08T18:22:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"email\",\"subject\":\"Date is wrong\",\"body\":\"Invite says Thursday 9 July. We agreed Monday 7 September. Which one do I trust?\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:28:00+02:00\"},{\"id\":\"R-41215\",\"receivedAt\":\"2026-04-08T19:23:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"My client came on 3 February instead of 2 March. We sorted it out.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:30:00+02:00\"},{\"id\":\"R-41216\",\"receivedAt\":\"2026-04-11T12:34:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"We had two people show up on 5 December. They were booked for 12 May.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:33:00+02:00\"},{\"id\":\"R-41217\",\"receivedAt\":\"2026-04-12T15:23:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"email\",\"subject\":\"Booking on the wrong date\",\"body\":\"The reminder for 9 May arrived for 5 September.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:34:00+02:00\"},{\"id\":\"R-41218\",\"receivedAt\":\"2026-04-12T18:55:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"email\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Customer booked 6 November and got an invite for 11 June. Please look at this.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:35:00+02:00\"},{\"id\":\"R-41219\",\"receivedAt\":\"2026-04-13T13:46:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Thursday 12 March showed as Thursday 3 December. I moved it myself.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:36:00+02:00\"},{\"id\":\"R-41220\",\"receivedAt\":\"2026-04-13T18:08:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"We had two people show up on 5 June. They were booked for 6 May.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:38:00+02:00\"},{\"id\":\"R-41221\",\"receivedAt\":\"2026-04-13T21:27:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"email\",\"subject\":\"Date is wrong\",\"body\":\"Booked for 2 July. The invite says 7 February.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:41:00+02:00\"},{\"id\":\"R-41222\",\"receivedAt\":\"2026-04-14T17:49:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Customer booked 1 October and got an invite for 10 January. Please look at this.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:43:00+02:00\"},{\"id\":\"R-41223\",\"receivedAt\":\"2026-04-14T19:08:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"email\",\"subject\":\"Wrong date again\",\"body\":\"Tuesday 8 December showed as Wednesday 12 August. I moved it myself.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:44:00+02:00\"},{\"id\":\"R-41224\",\"receivedAt\":\"2026-04-17T13:50:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"email\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Every booking we make shows the wrong day. 10 September is now 9 October.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:47:00+02:00\"},{\"id\":\"R-41225\",\"receivedAt\":\"2026-04-17T14:02:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"email\",\"subject\":\"Wrong date again\",\"body\":\"The reminder for 3 May arrived for 5 March.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:48:00+02:00\"},{\"id\":\"R-41227\",\"receivedAt\":\"2026-04-17T14:23:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"We had two people show up on 2 June. They were booked for 6 February.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:50:00+02:00\"},{\"id\":\"R-41228\",\"receivedAt\":\"2026-04-17T17:27:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Customer booked 2 July and got an invite for 7 February. Please look at this.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:51:00+02:00\"},{\"id\":\"R-41229\",\"receivedAt\":\"2026-04-17T20:59:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"Every booking we make shows the wrong day. 5 March is now 3 May.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:54:00+02:00\"},{\"id\":\"R-41230\",\"receivedAt\":\"2026-04-17T22:44:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"form\",\"subject\":\"Wrong day on the invite\",\"body\":\"My client came on 1 June instead of 6 January. We sorted it out.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:56:00+02:00\"},{\"id\":\"R-41231\",\"receivedAt\":\"2026-04-18T11:22:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Second time this month: 8 January turned into 1 August.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T09:58:00+02:00\"},{\"id\":\"R-41232\",\"receivedAt\":\"2026-04-19T13:15:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Date is wrong\",\"body\":\"Second time this month: 6 January turned into 1 June.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:00:00+02:00\"},{\"id\":\"R-41233\",\"receivedAt\":\"2026-04-19T21:27:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"email\",\"subject\":\"Month and day swapped?\",\"body\":\"We had two people show up on 10 November. They were booked for 11 October.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:01:00+02:00\"},{\"id\":\"R-41234\",\"receivedAt\":\"2026-04-20T07:46:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Every booking we make shows the wrong day. 1 March is now 3 January.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:03:00+02:00\"},{\"id\":\"R-41235\",\"receivedAt\":\"2026-04-20T10:50:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"app\",\"subject\":\"Wrong date again\",\"body\":\"Second time this month: 2 May turned into 5 February.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:06:00+02:00\"},{\"id\":\"R-41236\",\"receivedAt\":\"2026-04-20T11:52:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"The invite arrived before I made the booking. I would like to know how.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:08:00+02:00\"},{\"id\":\"R-41237\",\"receivedAt\":\"2026-04-20T21:02:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"app\",\"subject\":\"Date is wrong\",\"body\":\"The reminder for 12 January arrived for 1 December.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:08:00+02:00\"},{\"id\":\"R-41238\",\"receivedAt\":\"2026-04-20T22:16:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"Every booking we make shows the wrong day. 8 March is now 3 August.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:11:00+02:00\"},{\"id\":\"R-41239\",\"receivedAt\":\"2026-04-21T10:21:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"form\",\"subject\":\"Wrong day on the invite\",\"body\":\"The reminder for 8 November arrived for 11 August.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:13:00+02:00\"},{\"id\":\"R-41240\",\"receivedAt\":\"2026-04-21T12:34:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"form\",\"subject\":\"Month and day swapped?\",\"body\":\"Second time this month: 7 February turned into 2 July.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:14:00+02:00\"},{\"id\":\"R-41241\",\"receivedAt\":\"2026-04-21T19:21:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"form\",\"subject\":\"Invite came on the wrong day\",\"body\":\"We had two people show up on 8 June. They were booked for 6 August.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:15:00+02:00\"},{\"id\":\"R-41242\",\"receivedAt\":\"2026-04-22T14:50:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"The reminder for 5 October arrived for 10 May.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:16:00+02:00\"},{\"id\":\"R-41243\",\"receivedAt\":\"2026-04-22T21:56:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"My client came on 5 October instead of 10 May. We sorted it out.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:18:00+02:00\"},{\"id\":\"R-41244\",\"receivedAt\":\"2026-04-23T13:35:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"email\",\"subject\":\"Wrong date again\",\"body\":\"Second time this month: 1 December turned into 12 January.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:19:00+02:00\"},{\"id\":\"R-41245\",\"receivedAt\":\"2026-04-23T18:38:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"My client came on 10 November instead of 11 October. We sorted it out.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:21:00+02:00\"},{\"id\":\"R-41246\",\"receivedAt\":\"2026-04-24T10:27:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"form\",\"subject\":\"Dates mixed up\",\"body\":\"We had two people show up on 12 June. They were booked for 6 December.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:22:00+02:00\"},{\"id\":\"R-41247\",\"receivedAt\":\"2026-04-24T12:30:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Wrong day on the invite\",\"body\":\"Customer booked 11 March and got an invite for 3 November. Please look at this.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:25:00+02:00\"},{\"id\":\"R-41248\",\"receivedAt\":\"2026-04-24T15:13:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"form\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Invite says Wednesday 5 August. We agreed Friday 8 May. Which one do I trust?\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:27:00+02:00\"},{\"id\":\"R-41249\",\"receivedAt\":\"2026-04-24T19:27:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"email\",\"subject\":\"Date is wrong\",\"body\":\"My client came on 10 November instead of 11 October. We sorted it out.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:28:00+02:00\"},{\"id\":\"R-41250\",\"receivedAt\":\"2026-04-24T19:35:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"email\",\"subject\":\"Wrong date again\",\"body\":\"Booked for 10 December. The invite says 12 October.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:29:00+02:00\"},{\"id\":\"R-41251\",\"receivedAt\":\"2026-04-25T20:48:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"form\",\"subject\":\"Booking on the wrong date\",\"body\":\"Wednesday 7 January showed as Wednesday 1 July. I moved it myself.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:30:00+02:00\"},{\"id\":\"R-41251\",\"receivedAt\":\"2026-04-25T20:48:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"form\",\"subject\":\"Booking on the wrong date\",\"body\":\"Wednesday 7 January showed as Wednesday 1 July. I moved it myself.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:30:00+02:00\"},{\"id\":\"R-41252\",\"receivedAt\":\"2026-04-26T15:56:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"email\",\"subject\":\"Wrong date again\",\"body\":\"The reminder for 3 January arrived for 1 March.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:31:00+02:00\"},{\"id\":\"R-41253\",\"receivedAt\":\"2026-04-27T13:56:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"My client came on 4 February instead of 2 April. We sorted it out.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:33:00+02:00\"},{\"id\":\"R-41254\",\"receivedAt\":\"2026-04-28T20:08:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"The reminder for 8 April arrived for 4 August.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:35:00+02:00\"},{\"id\":\"R-41255\",\"receivedAt\":\"2026-04-29T13:22:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Dates mixed up\",\"body\":\"Customer booked 6 December and got an invite for 12 June. Please look at this.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:38:00+02:00\"},{\"id\":\"R-41256\",\"receivedAt\":\"2026-04-29T16:38:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"form\",\"subject\":\"Month and day swapped?\",\"body\":\"My client came on 6 July instead of 7 June. We sorted it out.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:40:00+02:00\"},{\"id\":\"R-41257\",\"receivedAt\":\"2026-04-30T09:53:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Month and day swapped?\",\"body\":\"Every booking we make shows the wrong day. 12 August is now 8 December.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:42:00+02:00\"},{\"id\":\"R-41258\",\"receivedAt\":\"2026-05-01T11:08:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"email\",\"subject\":\"Calendar invite is wrong\",\"body\":\"We had two people show up on 9 December. They were booked for 12 September.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:44:00+02:00\"},{\"id\":\"R-41259\",\"receivedAt\":\"2026-05-01T12:24:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"form\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"Customer booked 11 April and got an invite for 4 November. Please look at this.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:45:00+02:00\"},{\"id\":\"R-41260\",\"receivedAt\":\"2026-05-01T21:18:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"Second time this month: 1 November turned into 11 January.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:47:00+02:00\"},{\"id\":\"R-41261\",\"receivedAt\":\"2026-05-02T10:47:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"Booked for 2 September. The invite says 9 February.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:50:00+02:00\"},{\"id\":\"R-41262\",\"receivedAt\":\"2026-05-02T13:17:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"form\",\"subject\":\"Month and day swapped?\",\"body\":\"We had two people show up on 3 February. They were booked for 2 March.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:52:00+02:00\"},{\"id\":\"R-41263\",\"receivedAt\":\"2026-05-02T15:49:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"email\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"The reminder for 3 February arrived for 2 March.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:53:00+02:00\"},{\"id\":\"R-41264\",\"receivedAt\":\"2026-05-02T18:18:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"Invite says Sunday 5 April. We agreed Monday 4 May. Which one do I trust?\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:56:00+02:00\"},{\"id\":\"R-41265\",\"receivedAt\":\"2026-05-03T08:12:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"form\",\"subject\":\"Booking shows a different day\",\"body\":\"The reminder for 7 August arrived for 8 July.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T10:59:00+02:00\"},{\"id\":\"R-41266\",\"receivedAt\":\"2026-05-03T11:40:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"email\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Every booking we make shows the wrong day. 12 November is now 11 December.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:01:00+02:00\"},{\"id\":\"R-41267\",\"receivedAt\":\"2026-05-03T14:36:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Date is wrong\",\"body\":\"The calendar invite for 12 November landed on 11 December. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:02:00+02:00\"},{\"id\":\"R-41268\",\"receivedAt\":\"2026-05-03T16:23:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"email\",\"subject\":\"Wrong date again\",\"body\":\"The reminder for 5 February arrived for 2 May.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:03:00+02:00\"},{\"id\":\"R-41269\",\"receivedAt\":\"2026-05-04T14:49:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"Second time this month: 5 August turned into 8 May.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:05:00+02:00\"},{\"id\":\"R-41270\",\"receivedAt\":\"2026-05-04T16:03:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Our 5 June invoice meeting is shown as 6 May. We paid someone on the wrong day because of this. Not your problem. Noting it.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:08:00+02:00\"},{\"id\":\"R-41271\",\"receivedAt\":\"2026-05-04T16:33:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"email\",\"subject\":\"Wrong date again\",\"body\":\"Second time this month: 12 January turned into 1 December.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:10:00+02:00\"},{\"id\":\"R-41272\",\"receivedAt\":\"2026-05-04T21:05:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"app\",\"subject\":\"Wrong day on the invite\",\"body\":\"We had two people show up on 12 January. They were booked for 1 December.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:11:00+02:00\"},{\"id\":\"R-41273\",\"receivedAt\":\"2026-05-07T10:16:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"app\",\"subject\":\"Dates mixed up\",\"body\":\"Saturday 3 January showed as Sunday 1 March. I moved it myself.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:14:00+02:00\"},{\"id\":\"R-41274\",\"receivedAt\":\"2026-05-07T15:27:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"Friday 7 August showed as Wednesday 8 July. I moved it myself.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:16:00+02:00\"},{\"id\":\"R-41275\",\"receivedAt\":\"2026-05-07T18:27:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"form\",\"subject\":\"Month and day swapped?\",\"body\":\"My client came on 11 July instead of 7 November. We sorted it out.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:18:00+02:00\"},{\"id\":\"R-41276\",\"receivedAt\":\"2026-05-08T12:58:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"Customer booked 11 June and got an invite for 6 November. Please look at this.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:20:00+02:00\"},{\"id\":\"R-41277\",\"receivedAt\":\"2026-05-08T17:43:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"email\",\"subject\":\"Booking on the wrong date\",\"body\":\"The reminder for 11 January arrived for 1 November.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:23:00+02:00\"},{\"id\":\"R-41278\",\"receivedAt\":\"2026-05-08T18:54:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"Invite says Thursday 10 September. We agreed Friday 9 October. Which one do I trust?\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:25:00+02:00\"},{\"id\":\"R-41279\",\"receivedAt\":\"2026-05-08T19:21:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"email\",\"subject\":\"Appointment moved by itself\",\"body\":\"Second time this month: 6 November turned into 11 June.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:28:00+02:00\"},{\"id\":\"R-41280\",\"receivedAt\":\"2026-05-10T16:29:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Every booking we make shows the wrong day. 11 January is now 1 November.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:31:00+02:00\"},{\"id\":\"R-41281\",\"receivedAt\":\"2026-05-11T09:44:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"email\",\"subject\":\"Appointment moved by itself\",\"body\":\"Booked for 7 June. The invite says 6 July.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:34:00+02:00\"},{\"id\":\"R-41282\",\"receivedAt\":\"2026-05-12T13:50:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Second time this month: 11 April turned into 4 November.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:37:00+02:00\"},{\"id\":\"R-41283\",\"receivedAt\":\"2026-05-12T16:23:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"app\",\"subject\":\"Date is wrong\",\"body\":\"My client came on 10 December instead of 12 October. We sorted it out.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:40:00+02:00\"},{\"id\":\"R-41284\",\"receivedAt\":\"2026-05-14T11:06:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Booking on the wrong date\",\"body\":\"Every booking we make shows the wrong day. 6 August is now 8 June.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:42:00+02:00\"},{\"id\":\"R-41285\",\"receivedAt\":\"2026-05-14T22:27:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"form\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Booked for 1 December. The invite says 12 January.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:43:00+02:00\"},{\"id\":\"R-41286\",\"receivedAt\":\"2026-05-17T09:27:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"Invite says Monday 9 November. We agreed Friday 11 September. Which one do I trust?\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:45:00+02:00\"},{\"id\":\"R-41287\",\"receivedAt\":\"2026-05-17T17:10:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Date is wrong\",\"body\":\"Second time this month: 8 February turned into 2 August.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:47:00+02:00\"},{\"id\":\"R-41288\",\"receivedAt\":\"2026-05-17T21:53:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"Customer booked 7 October and got an invite for 10 July. Please look at this.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:49:00+02:00\"},{\"id\":\"R-41289\",\"receivedAt\":\"2026-05-18T15:42:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"Every booking we make shows the wrong day. 7 August is now 8 July.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:50:00+02:00\"},{\"id\":\"R-41290\",\"receivedAt\":\"2026-05-19T13:44:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"Is there a setting for \\\"my country writes the day first\\\". I have looked. I would pay for it.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:51:00+02:00\"},{\"id\":\"R-41291\",\"receivedAt\":\"2026-05-20T09:56:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"email\",\"subject\":\"Calendar invite is wrong\",\"body\":\"The calendar invite for 12 February landed on 2 December. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:53:00+02:00\"},{\"id\":\"R-41292\",\"receivedAt\":\"2026-05-20T14:29:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"form\",\"subject\":\"Wrong day on the invite\",\"body\":\"Tuesday 10 November showed as Sunday 11 October. I moved it myself.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:54:00+02:00\"},{\"id\":\"R-41293\",\"receivedAt\":\"2026-05-20T21:10:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"email\",\"subject\":\"Date is wrong\",\"body\":\"Customer booked 1 September and got an invite for 9 January. Please look at this.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:55:00+02:00\"},{\"id\":\"R-41294\",\"receivedAt\":\"2026-05-21T21:10:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"form\",\"subject\":\"Wrong date again\",\"body\":\"Thursday 5 November showed as Monday 11 May. I moved it myself.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T11:58:00+02:00\"},{\"id\":\"R-41295\",\"receivedAt\":\"2026-05-22T20:49:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Wrong date again\",\"body\":\"Invite says Monday 2 March. We agreed Tuesday 3 February. Which one do I trust?\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:01:00+02:00\"},{\"id\":\"R-41296\",\"receivedAt\":\"2026-05-23T18:39:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"email\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Invite says Monday 6 July. We agreed Sunday 7 June. Which one do I trust?\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:04:00+02:00\"},{\"id\":\"R-41297\",\"receivedAt\":\"2026-05-23T21:58:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Wrong date again\",\"body\":\"Customer booked 7 June and got an invite for 6 July. Please look at this.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:06:00+02:00\"},{\"id\":\"R-41298\",\"receivedAt\":\"2026-05-24T14:52:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"email\",\"subject\":\"Booking on the wrong date\",\"body\":\"The reminder for 12 January arrived for 1 December.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:08:00+02:00\"},{\"id\":\"R-41299\",\"receivedAt\":\"2026-05-24T14:39:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"email\",\"subject\":\"Month and day swapped?\",\"body\":\"We had two people show up on 9 October. They were booked for 10 September.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:08:00+02:00\"},{\"id\":\"R-41300\",\"receivedAt\":\"2026-05-24T22:57:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"email\",\"subject\":\"Month and day swapped?\",\"body\":\"Booked for 12 October. The invite says 10 December.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:10:00+02:00\"},{\"id\":\"R-41301\",\"receivedAt\":\"2026-05-26T09:53:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Wrong date again\",\"body\":\"Booked for 2 July. The invite says 7 February.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:12:00+02:00\"},{\"id\":\"R-41300\",\"receivedAt\":\"2026-05-24T22:57:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"email\",\"subject\":\"Month and day swapped?\",\"body\":\"Booked for 12 October. The invite says 10 December.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:10:00+02:00\"},{\"id\":\"R-41301\",\"receivedAt\":\"2026-05-26T09:53:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Wrong date again\",\"body\":\"Booked for 2 July. The invite says 7 February.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:12:00+02:00\"},{\"id\":\"R-41302\",\"receivedAt\":\"2026-05-26T18:23:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"email\",\"subject\":\"Dates mixed up\",\"body\":\"The reminder for 5 November arrived for 11 May.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:14:00+02:00\"},{\"id\":\"R-41303\",\"receivedAt\":\"2026-05-27T08:55:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"Booked for 8 November. The invite says 11 August.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:16:00+02:00\"},{\"id\":\"R-41304\",\"receivedAt\":\"2026-05-27T09:16:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"form\",\"subject\":\"Appointment moved by itself\",\"body\":\"The calendar invite for 8 January landed on 1 August. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:18:00+02:00\"},{\"id\":\"R-41305\",\"receivedAt\":\"2026-05-27T13:04:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"form\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Booked for 9 August. The invite says 8 September.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:19:00+02:00\"},{\"id\":\"R-41306\",\"receivedAt\":\"2026-05-27T14:19:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Thursday 10 December showed as Monday 12 October. I moved it myself.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:22:00+02:00\"},{\"id\":\"R-41308\",\"receivedAt\":\"2026-05-28T09:27:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"form\",\"subject\":\"Invite came on the wrong day\",\"body\":\"We had two people show up on 3 May. They were booked for 5 March.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:25:00+02:00\"},{\"id\":\"R-41309\",\"receivedAt\":\"2026-05-28T17:27:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Wrong date again\",\"body\":\"Thursday 8 January showed as Saturday 1 August. I moved it myself.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:28:00+02:00\"},{\"id\":\"R-41310\",\"receivedAt\":\"2026-05-29T21:44:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"The calendar invite for 12 July landed on 7 December. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:29:00+02:00\"},{\"id\":\"R-41311\",\"receivedAt\":\"2026-05-30T10:55:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"email\",\"subject\":\"Booking shows a different day\",\"body\":\"Booked for 8 May. The invite says 5 August.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:30:00+02:00\"},{\"id\":\"R-41312\",\"receivedAt\":\"2026-05-30T20:00:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"We had two people show up on 4 June. They were booked for 6 April.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:33:00+02:00\"},{\"id\":\"R-41313\",\"receivedAt\":\"2026-05-31T09:05:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Customer booked 11 May and got an invite for 5 November. Please look at this.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:36:00+02:00\"},{\"id\":\"R-41314\",\"receivedAt\":\"2026-05-31T13:28:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Booked for 8 April. The invite says 4 August.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:37:00+02:00\"},{\"id\":\"R-41315\",\"receivedAt\":\"2026-05-31T19:21:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"The calendar invite for 1 November landed on 11 January. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:38:00+02:00\"},{\"id\":\"R-41316\",\"receivedAt\":\"2026-06-01T18:59:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Friday 2 October showed as Tuesday 10 February. I moved it myself.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:40:00+02:00\"},{\"id\":\"R-41317\",\"receivedAt\":\"2026-06-01T20:05:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"app\",\"subject\":\"Wrong date again\",\"body\":\"Second time this month: 1 September turned into 9 January.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:42:00+02:00\"},{\"id\":\"R-41318\",\"receivedAt\":\"2026-06-02T22:28:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"app\",\"subject\":\"Wrong day on the invite\",\"body\":\"Every booking we make shows the wrong day. 12 November is now 11 December.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:44:00+02:00\"},{\"id\":\"R-41319\",\"receivedAt\":\"2026-06-03T12:43:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"Invite says Wednesday 4 November. We agreed Saturday 11 April. Which one do I trust?\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:45:00+02:00\"},{\"id\":\"R-41320\",\"receivedAt\":\"2026-06-04T15:35:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"We had two people show up on 5 November. They were booked for 11 May.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:47:00+02:00\"},{\"id\":\"R-41321\",\"receivedAt\":\"2026-06-04T16:56:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"form\",\"subject\":\"Dates mixed up\",\"body\":\"Customer booked 12 May and got an invite for 5 December. Please look at this.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:49:00+02:00\"},{\"id\":\"R-41322\",\"receivedAt\":\"2026-06-05T09:57:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"My client came on 10 December instead of 12 October. We sorted it out.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:52:00+02:00\"},{\"id\":\"R-41323\",\"receivedAt\":\"2026-06-05T12:35:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"form\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"The reminder for 12 August arrived for 8 December.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:53:00+02:00\"},{\"id\":\"R-41324\",\"receivedAt\":\"2026-06-05T16:33:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Customer booked 4 December and got an invite for 12 April. Please look at this.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:56:00+02:00\"},{\"id\":\"R-41325\",\"receivedAt\":\"2026-06-05T22:13:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"The reminder for 12 June arrived for 6 December.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T12:59:00+02:00\"},{\"id\":\"R-41327\",\"receivedAt\":\"2026-06-06T08:52:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"My client came on 9 January instead of 1 September. We sorted it out.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:02:00+02:00\"},{\"id\":\"R-41328\",\"receivedAt\":\"2026-06-06T20:06:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"My client came on 2 May instead of 5 February. We sorted it out.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:05:00+02:00\"},{\"id\":\"R-41329\",\"receivedAt\":\"2026-06-07T11:27:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"The calendar invite for 12 November landed on 11 December. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:06:00+02:00\"},{\"id\":\"R-41330\",\"receivedAt\":\"2026-06-07T16:11:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"app\",\"subject\":\"Wrong day on the invite\",\"body\":\"Customer booked 7 April and got an invite for 4 July. Please look at this.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:08:00+02:00\"},{\"id\":\"R-41331\",\"receivedAt\":\"2026-06-07T17:36:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"email\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"Customer booked 2 April and got an invite for 4 February. Please look at this.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:09:00+02:00\"},{\"id\":\"R-41332\",\"receivedAt\":\"2026-06-07T20:06:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"We had two people show up on 1 September. They were booked for 9 January.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:11:00+02:00\"},{\"id\":\"R-41333\",\"receivedAt\":\"2026-06-07T22:08:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"email\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Saturday 12 September showed as Wednesday 9 December. I moved it myself.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:14:00+02:00\"},{\"id\":\"R-41334\",\"receivedAt\":\"2026-06-08T10:59:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"My client came on 2 May instead of 5 February. We sorted it out.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:15:00+02:00\"},{\"id\":\"R-41335\",\"receivedAt\":\"2026-06-08T20:22:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"email\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"The calendar invite for 9 October landed on 10 September. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:16:00+02:00\"},{\"id\":\"R-41336\",\"receivedAt\":\"2026-06-08T20:25:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Wrong day on the invite\",\"body\":\"Tuesday 12 May showed as Saturday 5 December. I moved it myself.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:19:00+02:00\"},{\"id\":\"R-41337\",\"receivedAt\":\"2026-06-08T21:27:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"email\",\"subject\":\"Invite came on the wrong day\",\"body\":\"We had two people show up on 8 June. They were booked for 6 August.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:21:00+02:00\"},{\"id\":\"R-41338\",\"receivedAt\":\"2026-06-09T08:51:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Date is wrong\",\"body\":\"Saturday 7 February showed as Thursday 2 July. I moved it myself.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:22:00+02:00\"},{\"id\":\"R-41339\",\"receivedAt\":\"2026-06-09T22:38:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"form\",\"subject\":\"Appointment moved by itself\",\"body\":\"The calendar invite for 5 March landed on 3 May. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:25:00+02:00\"},{\"id\":\"R-41340\",\"receivedAt\":\"2026-06-10T18:22:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"Invite says Sunday 9 August. We agreed Tuesday 8 September. Which one do I trust?\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:27:00+02:00\"},{\"id\":\"R-41341\",\"receivedAt\":\"2026-06-10T22:43:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Booking shows a different day\",\"body\":\"The calendar invite for 9 June landed on 6 September. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:29:00+02:00\"},{\"id\":\"R-41342\",\"receivedAt\":\"2026-06-11T08:32:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"email\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Every booking we make shows the wrong day. 4 March is now 3 April.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:31:00+02:00\"},{\"id\":\"R-41343\",\"receivedAt\":\"2026-06-11T15:23:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"email\",\"subject\":\"Dates mixed up\",\"body\":\"The calendar invite for 6 May landed on 5 June. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:33:00+02:00\"},{\"id\":\"R-41344\",\"receivedAt\":\"2026-06-12T09:58:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"email\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Client in Lisbon got Tuesday. Client in Toronto got Monday. Same meeting. We held it twice.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:35:00+02:00\"},{\"id\":\"R-41345\",\"receivedAt\":\"2026-06-12T22:52:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"Customer booked 9 February and got an invite for 2 September. Please look at this.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:38:00+02:00\"},{\"id\":\"R-41346\",\"receivedAt\":\"2026-06-13T13:25:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Date is wrong\",\"body\":\"Booked for 11 January. The invite says 1 November.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:39:00+02:00\"},{\"id\":\"R-41347\",\"receivedAt\":\"2026-06-13T17:11:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"Second time this month: 1 July turned into 7 January.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:41:00+02:00\"},{\"id\":\"R-41348\",\"receivedAt\":\"2026-06-14T12:50:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"The reminder for 10 July arrived for 7 October.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:42:00+02:00\"},{\"id\":\"R-41349\",\"receivedAt\":\"2026-06-14T14:49:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"form\",\"subject\":\"Month and day swapped?\",\"body\":\"Thursday 10 September showed as Friday 9 October. I moved it myself.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:43:00+02:00\"},{\"id\":\"R-41350\",\"receivedAt\":\"2026-06-15T16:29:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Wrong date again\",\"body\":\"Second time this month: 2 June turned into 6 February.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:45:00+02:00\"},{\"id\":\"R-41351\",\"receivedAt\":\"2026-06-16T08:43:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"Every booking we make shows the wrong day. 11 February is now 2 November.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:47:00+02:00\"},{\"id\":\"R-41352\",\"receivedAt\":\"2026-06-16T10:44:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"Second time this month: 5 March turned into 3 May.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:48:00+02:00\"},{\"id\":\"R-41353\",\"receivedAt\":\"2026-06-16T10:46:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"email\",\"subject\":\"Month and day swapped?\",\"body\":\"Every booking we make shows the wrong day. 3 August is now 8 March.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:50:00+02:00\"},{\"id\":\"R-41352\",\"receivedAt\":\"2026-06-16T10:44:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"Second time this month: 5 March turned into 3 May.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:48:00+02:00\"},{\"id\":\"R-41353\",\"receivedAt\":\"2026-06-16T10:46:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"email\",\"subject\":\"Month and day swapped?\",\"body\":\"Every booking we make shows the wrong day. 3 August is now 8 March.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:50:00+02:00\"},{\"id\":\"R-41354\",\"receivedAt\":\"2026-06-16T15:49:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"The calendar invite for 8 June landed on 6 August. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:53:00+02:00\"},{\"id\":\"R-41355\",\"receivedAt\":\"2026-06-16T20:42:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"Customer booked 6 November and got an invite for 11 June. Please look at this.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:56:00+02:00\"},{\"id\":\"R-41356\",\"receivedAt\":\"2026-06-17T12:32:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Wednesday 5 August showed as Friday 8 May. I moved it myself.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T13:58:00+02:00\"},{\"id\":\"R-41357\",\"receivedAt\":\"2026-06-17T14:48:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Wednesday 1 July showed as Wednesday 7 January. I moved it myself.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:01:00+02:00\"},{\"id\":\"R-41358\",\"receivedAt\":\"2026-06-17T21:40:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Month and day swapped?\",\"body\":\"The reminder for 1 July arrived for 7 January.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:04:00+02:00\"},{\"id\":\"R-41359\",\"receivedAt\":\"2026-06-18T08:01:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"email\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Invite says Friday 4 September. We agreed Thursday 9 April. Which one do I trust?\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:06:00+02:00\"},{\"id\":\"R-41360\",\"receivedAt\":\"2026-06-18T11:29:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"email\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"We had two people show up on 4 October. They were booked for 10 April.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:09:00+02:00\"},{\"id\":\"R-41361\",\"receivedAt\":\"2026-06-18T21:08:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Booking on the wrong date\",\"body\":\"The calendar invite for 1 August landed on 8 January. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:12:00+02:00\"},{\"id\":\"R-41362\",\"receivedAt\":\"2026-06-19T13:21:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"email\",\"subject\":\"Date is wrong\",\"body\":\"Customer booked 12 February and got an invite for 2 December. Please look at this.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:14:00+02:00\"},{\"id\":\"R-41363\",\"receivedAt\":\"2026-06-19T14:27:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"email\",\"subject\":\"Month and day swapped?\",\"body\":\"My client came on 12 January instead of 1 December. We sorted it out.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:15:00+02:00\"},{\"id\":\"R-41364\",\"receivedAt\":\"2026-06-20T14:19:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"We had two people show up on 10 January. They were booked for 1 October.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:16:00+02:00\"},{\"id\":\"R-41365\",\"receivedAt\":\"2026-06-20T21:21:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"Invite says Tuesday 4 August. We agreed Wednesday 8 April. Which one do I trust?\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:19:00+02:00\"},{\"id\":\"R-41366\",\"receivedAt\":\"2026-06-21T13:17:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"form\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Sunday 11 October showed as Tuesday 10 November. I moved it myself.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:22:00+02:00\"},{\"id\":\"R-41367\",\"receivedAt\":\"2026-06-22T12:14:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"Wednesday 11 March showed as Tuesday 3 November. I moved it myself.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:25:00+02:00\"},{\"id\":\"R-41368\",\"receivedAt\":\"2026-06-24T09:08:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"We had two people show up on 9 April. They were booked for 4 September.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:27:00+02:00\"},{\"id\":\"R-41369\",\"receivedAt\":\"2026-06-25T11:43:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"form\",\"subject\":\"Wrong day on the invite\",\"body\":\"Booked for 5 November. The invite says 11 May.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:27:00+02:00\"},{\"id\":\"R-41370\",\"receivedAt\":\"2026-06-25T11:59:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"email\",\"subject\":\"Booking shows a different day\",\"body\":\"The calendar invite for 9 December landed on 12 September. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:29:00+02:00\"},{\"id\":\"R-41371\",\"receivedAt\":\"2026-06-25T15:06:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"app\",\"subject\":\"Wrong day on the invite\",\"body\":\"The calendar invite for 7 June landed on 6 July. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:32:00+02:00\"},{\"id\":\"R-41372\",\"receivedAt\":\"2026-06-25T20:34:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"form\",\"subject\":\"Dates mixed up\",\"body\":\"Invite says Tuesday 8 September. We agreed Sunday 9 August. Which one do I trust?\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:35:00+02:00\"},{\"id\":\"R-41373\",\"receivedAt\":\"2026-06-26T09:18:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"Booked for 7 March. The invite says 3 July.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:37:00+02:00\"},{\"id\":\"R-41374\",\"receivedAt\":\"2026-06-26T09:57:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"The reminder for 9 November arrived for 11 September.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:39:00+02:00\"},{\"id\":\"R-41375\",\"receivedAt\":\"2026-06-27T11:13:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"email\",\"subject\":\"Invite came on the wrong day\",\"body\":\"The calendar invite for 7 April landed on 4 July. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:41:00+02:00\"},{\"id\":\"R-41376\",\"receivedAt\":\"2026-06-27T19:29:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"The reminder for 12 March arrived for 3 December.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:42:00+02:00\"},{\"id\":\"R-41377\",\"receivedAt\":\"2026-06-28T10:38:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"Second time this month: 2 March turned into 3 February.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:43:00+02:00\"},{\"id\":\"R-41378\",\"receivedAt\":\"2026-06-29T08:06:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"The reminder for 7 February arrived for 2 July.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:44:00+02:00\"},{\"id\":\"R-41379\",\"receivedAt\":\"2026-06-30T08:21:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"We had two people show up on 12 October. They were booked for 10 December.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:47:00+02:00\"},{\"id\":\"R-41380\",\"receivedAt\":\"2026-06-30T10:27:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"email\",\"subject\":\"Month and day swapped?\",\"body\":\"We had two people show up on 7 May. They were booked for 5 July.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:49:00+02:00\"},{\"id\":\"R-41381\",\"receivedAt\":\"2026-06-30T16:46:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"My client came on 10 February instead of 2 October. We sorted it out.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:52:00+02:00\"},{\"id\":\"R-41382\",\"receivedAt\":\"2026-06-30T18:12:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"Every booking we make shows the wrong day. 6 August is now 8 June.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:53:00+02:00\"},{\"id\":\"R-41383\",\"receivedAt\":\"2026-07-01T13:45:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"Monday 3 August showed as Sunday 8 March. I moved it myself.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:55:00+02:00\"},{\"id\":\"R-41384\",\"receivedAt\":\"2026-07-01T15:19:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"form\",\"subject\":\"Calendar invite is wrong\",\"body\":\"The calendar invite for 8 January landed on 1 August. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:56:00+02:00\"},{\"id\":\"R-41385\",\"receivedAt\":\"2026-07-01T20:36:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"Second time this month: 5 December turned into 12 May.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T14:57:00+02:00\"},{\"id\":\"R-41386\",\"receivedAt\":\"2026-07-01T21:52:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"form\",\"subject\":\"Dates mixed up\",\"body\":\"Second time this month: 10 August turned into 8 October.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T15:00:00+02:00\"},{\"id\":\"R-41387\",\"receivedAt\":\"2026-07-02T08:17:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"form\",\"subject\":\"Date is wrong\",\"body\":\"Invite says Sunday 4 October. We agreed Friday 10 April. Which one do I trust?\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-02T15:01:00+02:00\"},{\"id\":\"R-41388\",\"receivedAt\":\"2026-07-02T21:41:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"email\",\"subject\":\"Wrong date again\",\"body\":\"Invite says Sunday 4 January. We agreed Wednesday 1 April. Which one do I trust?\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-03T00:32:00+02:00\"},{\"id\":\"R-41389\",\"receivedAt\":\"2026-07-03T19:42:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"email\",\"subject\":\"Dates mixed up\",\"body\":\"Wednesday 4 February showed as Thursday 2 April. I moved it myself.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-03T23:58:00+02:00\"},{\"id\":\"R-41390\",\"receivedAt\":\"2026-07-05T08:08:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Wrong day on the invite\",\"body\":\"We had two people show up on 9 August. They were booked for 8 September.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-05T10:56:00+02:00\"},{\"id\":\"R-41391\",\"receivedAt\":\"2026-07-05T11:06:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"email\",\"subject\":\"Booking on the wrong date\",\"body\":\"The reminder for 12 October arrived for 10 December.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-05T15:27:00+02:00\"},{\"id\":\"R-41392\",\"receivedAt\":\"2026-07-05T13:19:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"app\",\"subject\":\"Wrong date again\",\"body\":\"The reminder for 3 February arrived for 2 March.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-05T17:02:00+02:00\"},{\"id\":\"R-41393\",\"receivedAt\":\"2026-07-06T12:22:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Booking on the wrong date\",\"body\":\"The reminder for 1 July arrived for 7 January.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-06T15:28:00+02:00\"},{\"id\":\"R-41394\",\"receivedAt\":\"2026-07-06T13:12:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"We had two people show up on 1 September. They were booked for 9 January.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-06T18:00:00+02:00\"},{\"id\":\"R-41395\",\"receivedAt\":\"2026-07-07T17:15:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Sunday 5 July showed as Thursday 7 May. I moved it myself.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-07T18:54:00+02:00\"},{\"id\":\"R-41396\",\"receivedAt\":\"2026-07-07T19:19:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"form\",\"subject\":\"Dates mixed up\",\"body\":\"My client came on 10 April instead of 4 October. We sorted it out.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-07T23:59:00+02:00\"},{\"id\":\"R-41397\",\"receivedAt\":\"2026-07-07T19:05:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"form\",\"subject\":\"Calendar invite is wrong\",\"body\":\"My client came on 4 December instead of 12 April. We sorted it out.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-08T00:24:00+02:00\"},{\"id\":\"R-41398\",\"receivedAt\":\"2026-07-07T22:47:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"app\",\"subject\":\"Wrong day on the invite\",\"body\":\"The calendar invite for 7 June landed on 6 July. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-08T00:12:00+02:00\"},{\"id\":\"R-41399\",\"receivedAt\":\"2026-07-08T12:03:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"email\",\"subject\":\"Wrong date again\",\"body\":\"The reminder for 2 March arrived for 3 February.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-08T12:54:00+02:00\"},{\"id\":\"R-41400\",\"receivedAt\":\"2026-07-09T15:16:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"form\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"We had two people show up on 11 October. They were booked for 10 November.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-09T19:04:00+02:00\"},{\"id\":\"R-41401\",\"receivedAt\":\"2026-07-09T16:13:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"We had two people show up on 10 June. They were booked for 6 October.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-09T17:31:00+02:00\"},{\"id\":\"R-41402\",\"receivedAt\":\"2026-07-10T13:17:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"The reminder for 4 September arrived for 9 April.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-10T15:17:00+02:00\"},{\"id\":\"R-41403\",\"receivedAt\":\"2026-07-10T16:32:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"The reminder for 7 February arrived for 2 July.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-10T20:11:00+02:00\"},{\"id\":\"R-41402\",\"receivedAt\":\"2026-07-10T13:17:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"The reminder for 4 September arrived for 9 April.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-10T15:17:00+02:00\"},{\"id\":\"R-41403\",\"receivedAt\":\"2026-07-10T16:32:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"The reminder for 7 February arrived for 2 July.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-10T20:11:00+02:00\"},{\"id\":\"R-41404\",\"receivedAt\":\"2026-07-10T15:56:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Wrong date again\",\"body\":\"My client came on 1 February instead of 2 January. We sorted it out.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-10T20:23:00+02:00\"},{\"id\":\"R-41405\",\"receivedAt\":\"2026-07-11T15:22:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Appointment moved by itself\",\"body\":\"Every booking we make shows the wrong day. 1 October is now 10 January.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-11T15:45:00+02:00\"},{\"id\":\"R-41406\",\"receivedAt\":\"2026-07-11T17:06:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"form\",\"subject\":\"Wrong day on the invite\",\"body\":\"Every booking we make shows the wrong day. 8 July is now 7 August.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-11T20:34:00+02:00\"},{\"id\":\"R-41408\",\"receivedAt\":\"2026-07-12T14:40:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Wrong date again\",\"body\":\"Every booking we make shows the wrong day. 12 November is now 11 December.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-12T16:14:00+02:00\"},{\"id\":\"R-41409\",\"receivedAt\":\"2026-07-12T14:52:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"My client came on 4 June instead of 6 April. We sorted it out.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-12T18:38:00+02:00\"},{\"id\":\"R-41410\",\"receivedAt\":\"2026-07-12T15:02:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"form\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Invite says Friday 2 October. We agreed Tuesday 10 February. Which one do I trust?\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-12T16:52:00+02:00\"},{\"id\":\"R-41411\",\"receivedAt\":\"2026-07-12T17:04:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"email\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Invite says Friday 7 August. We agreed Wednesday 8 July. Which one do I trust?\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-12T20:29:00+02:00\"},{\"id\":\"R-41412\",\"receivedAt\":\"2026-07-12T22:40:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"form\",\"subject\":\"Date is wrong\",\"body\":\"Wednesday 8 July showed as Friday 7 August. I moved it myself.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-13T00:16:00+02:00\"},{\"id\":\"R-41413\",\"receivedAt\":\"2026-07-13T16:27:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"email\",\"subject\":\"Dates mixed up\",\"body\":\"The reminder for 10 May arrived for 5 October.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-13T19:21:00+02:00\"},{\"id\":\"R-41414\",\"receivedAt\":\"2026-07-13T20:54:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Invite says Monday 6 July. We agreed Sunday 7 June. Which one do I trust?\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-13T22:12:00+02:00\"},{\"id\":\"R-41415\",\"receivedAt\":\"2026-07-14T07:43:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"form\",\"subject\":\"Invite came on the wrong day\",\"body\":\"The calendar invite for 9 January landed on 1 September. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-14T12:44:00+02:00\"},{\"id\":\"R-41416\",\"receivedAt\":\"2026-07-14T09:29:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"form\",\"subject\":\"Month and day swapped?\",\"body\":\"The reminder for 1 November arrived for 11 January.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-14T14:01:00+02:00\"},{\"id\":\"R-41417\",\"receivedAt\":\"2026-07-14T14:21:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"app\",\"subject\":\"Wrong day on the invite\",\"body\":\"Your software sent my mother to the dentist on the wrong day. She went anyway. They fitted her in. This is not a complaint about the dentist.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-14T15:49:00+02:00\"},{\"id\":\"R-41418\",\"receivedAt\":\"2026-07-14T17:03:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"form\",\"subject\":\"Dates mixed up\",\"body\":\"The reminder for 1 December arrived for 12 January.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-14T21:39:00+02:00\"},{\"id\":\"R-41419\",\"receivedAt\":\"2026-07-15T17:57:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"email\",\"subject\":\"Appointment moved by itself\",\"body\":\"Booked for 9 August. The invite says 8 September.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-15T18:38:00+02:00\"},{\"id\":\"R-41420\",\"receivedAt\":\"2026-07-15T21:14:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"email\",\"subject\":\"Month and day swapped?\",\"body\":\"Invite says Monday 9 November. We agreed Friday 11 September. Which one do I trust?\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-15T21:37:00+02:00\"},{\"id\":\"R-41421\",\"receivedAt\":\"2026-07-15T22:49:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"My client came on 7 August instead of 8 July. We sorted it out.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-15T23:24:00+02:00\"},{\"id\":\"R-41422\",\"receivedAt\":\"2026-07-16T09:20:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Date is wrong\",\"body\":\"Invite says Wednesday 6 May. We agreed Friday 5 June. Which one do I trust?\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-16T11:45:00+02:00\"},{\"id\":\"R-41423\",\"receivedAt\":\"2026-07-16T12:00:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Wrong day on the invite\",\"body\":\"We had two people show up on 10 August. They were booked for 8 October.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-16T16:33:00+02:00\"},{\"id\":\"R-41424\",\"receivedAt\":\"2026-07-16T20:03:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"Customer booked 4 August and got an invite for 8 April. Please look at this.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-17T00:53:00+02:00\"},{\"id\":\"R-41425\",\"receivedAt\":\"2026-07-16T22:17:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"email\",\"subject\":\"Dates mixed up\",\"body\":\"Invite says Thursday 8 January. We agreed Saturday 1 August. Which one do I trust?\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-16T23:53:00+02:00\"},{\"id\":\"R-41427\",\"receivedAt\":\"2026-07-18T18:09:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"email\",\"subject\":\"Calendar invite is wrong\",\"body\":\"We had two people show up on 7 October. They were booked for 10 July.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-18T22:18:00+02:00\"},{\"id\":\"R-41428\",\"receivedAt\":\"2026-07-19T08:01:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"form\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"My client came on 6 July instead of 7 June. We sorted it out.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-19T11:13:00+02:00\"},{\"id\":\"R-41429\",\"receivedAt\":\"2026-07-19T15:45:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"Booked for 5 December. The invite says 12 May.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-19T19:24:00+02:00\"},{\"id\":\"R-41430\",\"receivedAt\":\"2026-07-19T22:06:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Tuesday 1 September showed as Friday 9 January. I moved it myself.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-19T22:42:00+02:00\"},{\"id\":\"R-41431\",\"receivedAt\":\"2026-07-20T12:27:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Dates mixed up\",\"body\":\"Invite says Friday 10 April. We agreed Sunday 4 October. Which one do I trust?\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-20T15:43:00+02:00\"},{\"id\":\"R-41432\",\"receivedAt\":\"2026-07-20T15:14:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"Monday 12 January showed as Tuesday 1 December. I moved it myself.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-20T16:02:00+02:00\"},{\"id\":\"R-41433\",\"receivedAt\":\"2026-07-21T13:32:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Customer booked 12 July and got an invite for 7 December. Please look at this.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-21T15:19:00+02:00\"},{\"id\":\"R-41434\",\"receivedAt\":\"2026-07-21T18:41:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"email\",\"subject\":\"Invite came on the wrong day\",\"body\":\"The reminder for 1 October arrived for 10 January.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-21T21:10:00+02:00\"},{\"id\":\"R-41435\",\"receivedAt\":\"2026-07-21T19:00:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Booking on the wrong date\",\"body\":\"Customer booked 7 October and got an invite for 10 July. Please look at this.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-22T00:47:00+02:00\"},{\"id\":\"R-41436\",\"receivedAt\":\"2026-07-21T21:40:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Wrong date again\",\"body\":\"Customer booked 2 January and got an invite for 1 February. Please look at this.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-22T00:01:00+02:00\"},{\"id\":\"R-41437\",\"receivedAt\":\"2026-07-22T07:02:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"Wednesday 4 March showed as Friday 3 April. I moved it myself.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-22T10:59:00+02:00\"},{\"id\":\"R-41438\",\"receivedAt\":\"2026-07-22T11:54:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"Wednesday 3 June showed as Friday 6 March. I moved it myself.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-22T16:24:00+02:00\"},{\"id\":\"R-41439\",\"receivedAt\":\"2026-07-22T14:51:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"form\",\"subject\":\"Date is wrong\",\"body\":\"Booked for 3 January. The invite says 1 March.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-22T15:38:00+02:00\"},{\"id\":\"R-41440\",\"receivedAt\":\"2026-07-23T16:06:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"email\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Booked for 1 November. The invite says 11 January.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-23T18:10:00+02:00\"},{\"id\":\"R-41441\",\"receivedAt\":\"2026-07-23T15:17:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"form\",\"subject\":\"Dates mixed up\",\"body\":\"The reminder for 6 April arrived for 4 June.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-23T17:49:00+02:00\"},{\"id\":\"R-41442\",\"receivedAt\":\"2026-07-24T10:15:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"email\",\"subject\":\"Month and day swapped?\",\"body\":\"Every booking we make shows the wrong day. 4 June is now 6 April.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-24T11:20:00+02:00\"},{\"id\":\"R-41443\",\"receivedAt\":\"2026-07-24T12:28:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Wrong date again\",\"body\":\"Second time this month: 10 May turned into 5 October.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-24T16:23:00+02:00\"},{\"id\":\"R-41444\",\"receivedAt\":\"2026-07-25T21:59:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Customer booked 2 May and got an invite for 5 February. Please look at this.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-26T00:11:00+02:00\"},{\"id\":\"R-41445\",\"receivedAt\":\"2026-07-26T09:05:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"email\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Second time this month: 10 March turned into 3 October.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-26T10:34:00+02:00\"},{\"id\":\"R-41446\",\"receivedAt\":\"2026-07-27T18:22:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"app\",\"subject\":\"Wrong day on the invite\",\"body\":\"We had two people show up on 6 May. They were booked for 5 June.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-27T20:30:00+02:00\"},{\"id\":\"R-41447\",\"receivedAt\":\"2026-07-27T21:45:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Calendar invite is wrong\",\"body\":\"My client came on 6 February instead of 2 June. We sorted it out.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-27T22:50:00+02:00\"},{\"id\":\"R-41448\",\"receivedAt\":\"2026-07-28T09:48:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"email\",\"subject\":\"Date is wrong\",\"body\":\"Tuesday 4 August showed as Wednesday 8 April. I moved it myself.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-28T12:42:00+02:00\"},{\"id\":\"R-41449\",\"receivedAt\":\"2026-07-29T17:47:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"form\",\"subject\":\"Wrong day on the invite\",\"body\":\"Thursday 8 January showed as Saturday 1 August. I moved it myself.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-29T22:38:00+02:00\"},{\"id\":\"R-41450\",\"receivedAt\":\"2026-07-29T20:22:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"Sunday 5 April showed as Monday 4 May. I moved it myself.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-30T01:08:00+02:00\"},{\"id\":\"R-41451\",\"receivedAt\":\"2026-07-30T11:32:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"email\",\"subject\":\"Date is wrong\",\"body\":\"We had two people show up on 6 August. They were booked for 8 June.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-30T14:50:00+02:00\"},{\"id\":\"R-41452\",\"receivedAt\":\"2026-07-30T11:48:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Date is wrong\",\"body\":\"We had two people show up on 2 October. They were booked for 10 February.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-30T14:34:00+02:00\"},{\"id\":\"R-41453\",\"receivedAt\":\"2026-07-30T15:44:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"form\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Booked for 10 February. The invite says 2 October.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-30T19:05:00+02:00\"},{\"id\":\"R-41454\",\"receivedAt\":\"2026-07-31T16:31:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"app\",\"subject\":\"Wrong day on the invite\",\"body\":\"The calendar invite for 10 June landed on 6 October. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-31T20:19:00+02:00\"},{\"id\":\"R-41455\",\"receivedAt\":\"2026-07-31T17:03:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Booking shows a different day\",\"body\":\"My client came on 5 September instead of 9 May. We sorted it out.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-31T21:06:00+02:00\"},{\"id\":\"R-41454\",\"receivedAt\":\"2026-07-31T16:31:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"app\",\"subject\":\"Wrong day on the invite\",\"body\":\"The calendar invite for 10 June landed on 6 October. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-31T20:19:00+02:00\"},{\"id\":\"R-41455\",\"receivedAt\":\"2026-07-31T17:03:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Booking shows a different day\",\"body\":\"My client came on 5 September instead of 9 May. We sorted it out.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-31T21:06:00+02:00\"},{\"id\":\"R-41456\",\"receivedAt\":\"2026-07-31T17:35:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"form\",\"subject\":\"Invite came on the wrong day\",\"body\":\"My client came on 6 January instead of 1 June. We sorted it out.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-31T21:49:00+02:00\"},{\"id\":\"R-41457\",\"receivedAt\":\"2026-07-31T19:10:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"Customer booked 6 February and got an invite for 2 June. Please look at this.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-07-31T20:30:00+02:00\"},{\"id\":\"R-41458\",\"receivedAt\":\"2026-08-01T08:35:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Customer booked 2 September and got an invite for 9 February. Please look at this.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-01T11:44:00+02:00\"},{\"id\":\"R-41459\",\"receivedAt\":\"2026-08-01T09:27:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"Second time this month: 9 June turned into 6 September.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-01T11:21:00+02:00\"},{\"id\":\"R-41460\",\"receivedAt\":\"2026-08-01T13:05:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"form\",\"subject\":\"Month and day swapped?\",\"body\":\"Second time this month: 5 July turned into 7 May.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-01T15:09:00+02:00\"},{\"id\":\"R-41461\",\"receivedAt\":\"2026-08-01T16:27:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"We had two people show up on 5 March. They were booked for 3 May.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-01T18:12:00+02:00\"},{\"id\":\"R-41462\",\"receivedAt\":\"2026-08-01T16:35:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Wrong date again\",\"body\":\"Every booking we make shows the wrong day. 8 April is now 4 August.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-01T21:29:00+02:00\"},{\"id\":\"R-41463\",\"receivedAt\":\"2026-08-02T07:37:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"app\",\"subject\":\"Wrong date again\",\"body\":\"Second time this month: 5 October turned into 10 May.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-02T11:04:00+02:00\"},{\"id\":\"R-41464\",\"receivedAt\":\"2026-08-02T14:27:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Date is wrong\",\"body\":\"Invite says Friday 4 December. We agreed Sunday 12 April. Which one do I trust?\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-02T19:08:00+02:00\"},{\"id\":\"R-41465\",\"receivedAt\":\"2026-08-04T07:55:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"The calendar invite for 10 August landed on 8 October. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-04T09:39:00+02:00\"},{\"id\":\"R-41466\",\"receivedAt\":\"2026-08-04T22:44:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"We had two people show up on 9 November. They were booked for 11 September.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-05T01:00:00+02:00\"},{\"id\":\"R-41467\",\"receivedAt\":\"2026-08-05T14:32:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"form\",\"subject\":\"Month and day swapped?\",\"body\":\"Saturday 10 January showed as Thursday 1 October. I moved it myself.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-05T15:41:00+02:00\"},{\"id\":\"R-41468\",\"receivedAt\":\"2026-08-05T14:53:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Booked for 6 May. The invite says 5 June.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-05T18:30:00+02:00\"},{\"id\":\"R-41469\",\"receivedAt\":\"2026-08-05T13:59:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Wrong date again\",\"body\":\"The reminder for 1 August arrived for 8 January.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-05T18:37:00+02:00\"},{\"id\":\"R-41470\",\"receivedAt\":\"2026-08-06T11:37:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"The calendar invite for 10 December landed on 12 October. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-06T15:35:00+02:00\"},{\"id\":\"R-41471\",\"receivedAt\":\"2026-08-06T18:29:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Second time this month: 11 January turned into 1 November.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-06T20:29:00+02:00\"},{\"id\":\"R-41472\",\"receivedAt\":\"2026-08-09T20:37:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"form\",\"subject\":\"Wrong day on the invite\",\"body\":\"Tuesday 9 June showed as Sunday 6 September. I moved it myself.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-09T23:31:00+02:00\"},{\"id\":\"R-41473\",\"receivedAt\":\"2026-08-10T15:27:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"email\",\"subject\":\"Date is wrong\",\"body\":\"Wednesday 1 July showed as Wednesday 7 January. I moved it myself.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-10T20:20:00+02:00\"},{\"id\":\"R-41474\",\"receivedAt\":\"2026-08-11T11:28:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"The calendar invite for 4 January landed on 1 April. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-11T16:09:00+02:00\"},{\"id\":\"R-41475\",\"receivedAt\":\"2026-08-11T19:53:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Booked for 2 July. The invite says 7 February.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-11T23:22:00+02:00\"},{\"id\":\"R-41476\",\"receivedAt\":\"2026-08-12T09:16:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Booked for 2 March. The invite says 3 February.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-12T12:12:00+02:00\"},{\"id\":\"R-41477\",\"receivedAt\":\"2026-08-12T22:58:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Booking on the wrong date\",\"body\":\"Every booking we make shows the wrong day. 10 June is now 6 October.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-12T23:38:00+02:00\"},{\"id\":\"R-41478\",\"receivedAt\":\"2026-08-13T09:09:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Invite came on the wrong day\",\"body\":\"We had two people show up on 3 June. They were booked for 6 March.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-13T13:41:00+02:00\"},{\"id\":\"R-41479\",\"receivedAt\":\"2026-08-14T09:32:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Invite says Thursday 10 September. We agreed Friday 9 October. Which one do I trust?\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-14T14:25:00+02:00\"},{\"id\":\"R-41480\",\"receivedAt\":\"2026-08-14T14:24:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"Monday 8 June showed as Thursday 6 August. I moved it myself.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-14T15:01:00+02:00\"},{\"id\":\"R-41481\",\"receivedAt\":\"2026-08-14T15:28:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"email\",\"subject\":\"Booking shows a different day\",\"body\":\"We had two people show up on 12 January. They were booked for 1 December.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-14T20:20:00+02:00\"},{\"id\":\"R-41482\",\"receivedAt\":\"2026-08-14T14:59:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"email\",\"subject\":\"Booking on the wrong date\",\"body\":\"The reminder for 1 November arrived for 11 January.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-14T18:56:00+02:00\"},{\"id\":\"R-41483\",\"receivedAt\":\"2026-08-14T17:27:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"The reminder for 2 May arrived for 5 February.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-14T20:25:00+02:00\"},{\"id\":\"R-41484\",\"receivedAt\":\"2026-08-14T17:28:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"Thursday 8 January showed as Saturday 1 August. I moved it myself.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-14T20:17:00+02:00\"},{\"id\":\"R-41485\",\"receivedAt\":\"2026-08-14T21:55:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"form\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"The reminder for 4 November arrived for 11 April.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-14T22:20:00+02:00\"},{\"id\":\"R-41486\",\"receivedAt\":\"2026-08-15T09:19:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"Customer booked 5 December and got an invite for 12 May. Please look at this.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-15T10:14:00+02:00\"},{\"id\":\"R-41487\",\"receivedAt\":\"2026-08-15T14:00:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"The reminder for 10 September arrived for 9 October.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-15T15:55:00+02:00\"},{\"id\":\"R-41488\",\"receivedAt\":\"2026-08-17T16:50:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"Monday 6 July showed as Sunday 7 June. I moved it myself.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-17T21:49:00+02:00\"},{\"id\":\"R-41489\",\"receivedAt\":\"2026-08-18T09:32:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Wrong day on the invite\",\"body\":\"The reminder for 5 April arrived for 4 May.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-18T13:37:00+02:00\"},{\"id\":\"R-41490\",\"receivedAt\":\"2026-08-18T10:36:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"app\",\"subject\":\"Dates mixed up\",\"body\":\"We had two people show up on 6 February. They were booked for 2 June.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-18T12:17:00+02:00\"},{\"id\":\"R-41491\",\"receivedAt\":\"2026-08-18T17:53:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"app\",\"subject\":\"Wrong date again\",\"body\":\"Booked for 12 October. The invite says 10 December.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-18T18:22:00+02:00\"},{\"id\":\"R-41492\",\"receivedAt\":\"2026-08-19T12:08:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"Second time this month: 12 November turned into 11 December.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-19T16:11:00+02:00\"},{\"id\":\"R-41493\",\"receivedAt\":\"2026-08-19T11:18:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"form\",\"subject\":\"Dates mixed up\",\"body\":\"The reminder for 2 July arrived for 7 February.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-19T17:16:00+02:00\"},{\"id\":\"R-41494\",\"receivedAt\":\"2026-08-19T16:11:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"app\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"Customer booked 3 November and got an invite for 11 March. Please look at this.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-19T18:42:00+02:00\"},{\"id\":\"R-41495\",\"receivedAt\":\"2026-08-19T15:12:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"Invite says Tuesday 10 February. We agreed Friday 2 October. Which one do I trust?\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-19T19:04:00+02:00\"},{\"id\":\"R-41496\",\"receivedAt\":\"2026-08-19T18:17:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"email\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Booked for 11 February. The invite says 2 November.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-19T19:47:00+02:00\"},{\"id\":\"R-41497\",\"receivedAt\":\"2026-08-19T22:37:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Date is wrong\",\"body\":\"Second time this month: 12 November turned into 11 December.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-20T02:54:00+02:00\"},{\"id\":\"R-41498\",\"receivedAt\":\"2026-08-20T14:10:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Second time this month: 9 August turned into 8 September.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-20T16:29:00+02:00\"},{\"id\":\"R-41499\",\"receivedAt\":\"2026-08-20T16:53:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"app\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Second time this month: 3 June turned into 6 March.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-20T17:33:00+02:00\"},{\"id\":\"R-41500\",\"receivedAt\":\"2026-08-20T22:53:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"Second time this month: 6 February turned into 2 June.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-20T23:41:00+02:00\"},{\"id\":\"R-41501\",\"receivedAt\":\"2026-08-21T08:13:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"email\",\"subject\":\"Date is wrong\",\"body\":\"Invite says Monday 7 September. We agreed Thursday 9 July. Which one do I trust?\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-21T11:55:00+02:00\"},{\"id\":\"R-41502\",\"receivedAt\":\"2026-08-21T09:49:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Thursday 5 March showed as Sunday 3 May. I moved it myself.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-21T09:59:00+02:00\"},{\"id\":\"R-41503\",\"receivedAt\":\"2026-08-21T17:09:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"My client came on 1 February instead of 2 January. We sorted it out.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-21T18:38:00+02:00\"},{\"id\":\"R-41504\",\"receivedAt\":\"2026-08-21T19:24:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"Customer booked 9 November and got an invite for 11 September. Please look at this.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-21T20:13:00+02:00\"},{\"id\":\"R-41505\",\"receivedAt\":\"2026-08-22T12:08:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"email\",\"subject\":\"Appointment moved by itself\",\"body\":\"Customer booked 9 June and got an invite for 6 September. Please look at this.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-22T13:25:00+02:00\"},{\"id\":\"R-41504\",\"receivedAt\":\"2026-08-21T19:24:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"Customer booked 9 November and got an invite for 11 September. Please look at this.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-21T20:13:00+02:00\"},{\"id\":\"R-41505\",\"receivedAt\":\"2026-08-22T12:08:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"email\",\"subject\":\"Appointment moved by itself\",\"body\":\"Customer booked 9 June and got an invite for 6 September. Please look at this.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-22T13:25:00+02:00\"},{\"id\":\"R-41506\",\"receivedAt\":\"2026-08-22T14:21:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"app\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Invite says Friday 8 May. We agreed Wednesday 5 August. Which one do I trust?\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-22T15:30:00+02:00\"},{\"id\":\"R-41508\",\"receivedAt\":\"2026-08-22T18:19:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"Booked for 12 July. The invite says 7 December.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-22T23:00:00+02:00\"},{\"id\":\"R-41509\",\"receivedAt\":\"2026-08-24T15:09:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Booking shows a different day\",\"body\":\"Sunday 7 June showed as Monday 6 July. I moved it myself.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-24T15:25:00+02:00\"},{\"id\":\"R-41510\",\"receivedAt\":\"2026-08-24T20:19:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Customer booked 12 March and got an invite for 3 December. Please look at this.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-24T21:54:00+02:00\"},{\"id\":\"R-41511\",\"receivedAt\":\"2026-08-26T14:32:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"email\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"Every booking we make shows the wrong day. 5 October is now 10 May.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-26T18:54:00+02:00\"},{\"id\":\"R-41512\",\"receivedAt\":\"2026-08-26T21:51:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Monday 8 June showed as Thursday 6 August. I moved it myself.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-27T00:32:00+02:00\"},{\"id\":\"R-41513\",\"receivedAt\":\"2026-08-26T22:28:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"form\",\"subject\":\"Month and day swapped?\",\"body\":\"Second time this month: 2 September turned into 9 February.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-27T00:01:00+02:00\"},{\"id\":\"R-41514\",\"receivedAt\":\"2026-08-27T17:35:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"I have started telling clients the date in words. \\\"The second Tuesday.\\\" It works. Your product is now a phone call.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-27T19:49:00+02:00\"},{\"id\":\"R-41515\",\"receivedAt\":\"2026-08-27T20:34:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"Booked for 6 April. The invite says 4 June.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-28T02:32:00+02:00\"},{\"id\":\"R-41516\",\"receivedAt\":\"2026-08-28T07:30:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"email\",\"subject\":\"Invite came on the wrong day\",\"body\":\"My client came on 7 December instead of 12 July. We sorted it out.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-28T08:56:00+02:00\"},{\"id\":\"R-41517\",\"receivedAt\":\"2026-08-29T09:25:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"email\",\"subject\":\"Booking on the wrong date\",\"body\":\"Customer booked 10 September and got an invite for 9 October. Please look at this.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-29T14:20:00+02:00\"},{\"id\":\"R-41518\",\"receivedAt\":\"2026-08-29T18:47:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"app\",\"subject\":\"Wrong date again\",\"body\":\"My client came on 7 November instead of 11 July. We sorted it out.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-29T21:45:00+02:00\"},{\"id\":\"R-41519\",\"receivedAt\":\"2026-08-29T19:02:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"form\",\"subject\":\"Booking on the wrong date\",\"body\":\"Invite says Friday 3 April. We agreed Wednesday 4 March. Which one do I trust?\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-29T23:24:00+02:00\"},{\"id\":\"R-41520\",\"receivedAt\":\"2026-08-29T19:09:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"email\",\"subject\":\"Appointment moved by itself\",\"body\":\"The calendar invite for 7 November landed on 11 July. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-30T00:14:00+02:00\"},{\"id\":\"R-41521\",\"receivedAt\":\"2026-08-30T11:29:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Dates mixed up\",\"body\":\"Customer booked 7 May and got an invite for 5 July. Please look at this.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-30T15:39:00+02:00\"},{\"id\":\"R-41522\",\"receivedAt\":\"2026-08-30T14:29:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Customer booked 7 December and got an invite for 12 July. Please look at this.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-30T17:41:00+02:00\"},{\"id\":\"R-41523\",\"receivedAt\":\"2026-08-31T11:17:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"My client came on 11 July instead of 7 November. We sorted it out.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-31T16:08:00+02:00\"},{\"id\":\"R-41524\",\"receivedAt\":\"2026-08-31T13:30:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"app\",\"subject\":\"Booking shows a different day\",\"body\":\"The calendar invite for 11 October landed on 10 November. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-31T16:12:00+02:00\"},{\"id\":\"R-41525\",\"receivedAt\":\"2026-08-31T19:47:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"email\",\"subject\":\"Wrong date again\",\"body\":\"Customer booked 12 January and got an invite for 1 December. Please look at this.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-08-31T23:25:00+02:00\"},{\"id\":\"R-41527\",\"receivedAt\":\"2026-08-31T22:57:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"We had two people show up on 9 October. They were booked for 10 September.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-01T03:49:00+02:00\"},{\"id\":\"R-41528\",\"receivedAt\":\"2026-09-01T08:30:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Wednesday 7 January showed as Wednesday 1 July. I moved it myself.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-01T12:36:00+02:00\"},{\"id\":\"R-41529\",\"receivedAt\":\"2026-09-01T20:06:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"form\",\"subject\":\"Month and day swapped?\",\"body\":\"Booked for 5 November. The invite says 11 May.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-02T00:10:00+02:00\"},{\"id\":\"R-41530\",\"receivedAt\":\"2026-09-01T20:56:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Wrong date again\",\"body\":\"We had two people show up on 3 July. They were booked for 7 March.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-01T21:53:00+02:00\"},{\"id\":\"R-41531\",\"receivedAt\":\"2026-09-02T09:34:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Date is wrong\",\"body\":\"Customer booked 3 August and got an invite for 8 March. Please look at this.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-02T12:37:00+02:00\"},{\"id\":\"R-41532\",\"receivedAt\":\"2026-09-02T09:00:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"email\",\"subject\":\"Month and day swapped?\",\"body\":\"Booked for 5 August. The invite says 8 May.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-02T13:04:00+02:00\"},{\"id\":\"R-41533\",\"receivedAt\":\"2026-09-03T12:19:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Calendar invite is wrong\",\"body\":\"The calendar invite for 10 September landed on 9 October. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-03T14:39:00+02:00\"},{\"id\":\"R-41534\",\"receivedAt\":\"2026-09-03T19:14:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"email\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Saturday 5 December showed as Tuesday 12 May. I moved it myself.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-03T20:42:00+02:00\"},{\"id\":\"R-41535\",\"receivedAt\":\"2026-09-03T20:34:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"Booked for 5 August. The invite says 8 May.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-03T21:45:00+02:00\"},{\"id\":\"R-41536\",\"receivedAt\":\"2026-09-04T13:31:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"The reminder for 5 December arrived for 12 May.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-04T16:10:00+02:00\"},{\"id\":\"R-41537\",\"receivedAt\":\"2026-09-04T14:11:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Date is wrong\",\"body\":\"Saturday 10 January showed as Thursday 1 October. I moved it myself.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-04T15:08:00+02:00\"},{\"id\":\"R-41538\",\"receivedAt\":\"2026-09-04T16:25:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Dates mixed up\",\"body\":\"Invite says Wednesday 4 February. We agreed Thursday 2 April. Which one do I trust?\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-04T19:14:00+02:00\"},{\"id\":\"R-41539\",\"receivedAt\":\"2026-09-04T16:31:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"form\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"The reminder for 2 March arrived for 3 February.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-04T19:44:00+02:00\"},{\"id\":\"R-41540\",\"receivedAt\":\"2026-09-05T13:58:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Month and day swapped?\",\"body\":\"Invite says Tuesday 2 June. We agreed Friday 6 February. Which one do I trust?\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-05T15:57:00+02:00\"},{\"id\":\"R-41541\",\"receivedAt\":\"2026-09-06T10:14:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"My client came on 10 January instead of 1 October. We sorted it out.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-06T12:15:00+02:00\"},{\"id\":\"R-41542\",\"receivedAt\":\"2026-09-06T14:06:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"form\",\"subject\":\"Invite came on the wrong day\",\"body\":\"The reminder for 11 May arrived for 5 November.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-06T15:36:00+02:00\"},{\"id\":\"R-41543\",\"receivedAt\":\"2026-09-06T15:04:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"app\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Second time this month: 1 February turned into 2 January.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-06T19:17:00+02:00\"},{\"id\":\"R-41544\",\"receivedAt\":\"2026-09-06T17:10:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Sunday 10 May showed as Monday 5 October. I moved it myself.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-06T18:43:00+02:00\"},{\"id\":\"R-41545\",\"receivedAt\":\"2026-09-07T08:06:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"Wednesday 6 May showed as Friday 5 June. I moved it myself.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-07T11:42:00+02:00\"},{\"id\":\"R-41546\",\"receivedAt\":\"2026-09-07T09:00:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"app\",\"subject\":\"Wrong day on the invite\",\"body\":\"The calendar invite for 1 December landed on 12 January. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-07T11:35:00+02:00\"},{\"id\":\"R-41547\",\"receivedAt\":\"2026-09-07T21:27:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Wrong day on the invite\",\"body\":\"Every booking we make shows the wrong day. 8 November is now 11 August.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-08T01:17:00+02:00\"},{\"id\":\"R-41548\",\"receivedAt\":\"2026-09-08T08:51:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"My client came on 9 December instead of 12 September. We sorted it out.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-08T12:33:00+02:00\"},{\"id\":\"R-41549\",\"receivedAt\":\"2026-09-08T10:00:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Friday 3 July showed as Saturday 7 March. I moved it myself.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-08T15:59:00+02:00\"},{\"id\":\"R-41550\",\"receivedAt\":\"2026-09-08T17:55:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Monday 7 September showed as Thursday 9 July. I moved it myself.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-08T22:17:00+02:00\"},{\"id\":\"R-41551\",\"receivedAt\":\"2026-09-08T18:03:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Date is wrong\",\"body\":\"Second time this month: 9 June turned into 6 September.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-08T22:44:00+02:00\"},{\"id\":\"R-41552\",\"receivedAt\":\"2026-09-09T10:06:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"email\",\"subject\":\"Invite came on the wrong day\",\"body\":\"We had two people show up on 5 January. They were booked for 1 May.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-09T13:15:00+02:00\"},{\"id\":\"R-41553\",\"receivedAt\":\"2026-09-09T14:21:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"Booked for 11 February. The invite says 2 November.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-09T16:21:00+02:00\"},{\"id\":\"R-41554\",\"receivedAt\":\"2026-09-09T17:50:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Customer booked 8 February and got an invite for 2 August. Please look at this.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-09T19:56:00+02:00\"},{\"id\":\"R-41555\",\"receivedAt\":\"2026-09-10T15:00:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"app\",\"subject\":\"Date is wrong\",\"body\":\"My client came on 1 November instead of 11 January. We sorted it out.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-10T16:14:00+02:00\"},{\"id\":\"R-41556\",\"receivedAt\":\"2026-09-10T21:14:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"app\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Invite says Tuesday 10 February. We agreed Friday 2 October. Which one do I trust?\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-10T22:39:00+02:00\"},{\"id\":\"R-41557\",\"receivedAt\":\"2026-09-11T09:38:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"email\",\"subject\":\"Dates mixed up\",\"body\":\"The calendar invite for 4 October landed on 10 April. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-11T12:37:00+02:00\"},{\"id\":\"R-41556\",\"receivedAt\":\"2026-09-10T21:14:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"app\",\"subject\":\"Calendar invite is wrong\",\"body\":\"Invite says Tuesday 10 February. We agreed Friday 2 October. Which one do I trust?\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-10T22:39:00+02:00\"},{\"id\":\"R-41557\",\"receivedAt\":\"2026-09-11T09:38:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"email\",\"subject\":\"Dates mixed up\",\"body\":\"The calendar invite for 4 October landed on 10 April. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-11T12:37:00+02:00\"},{\"id\":\"R-41558\",\"receivedAt\":\"2026-09-11T13:08:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"The reminder for 4 June arrived for 6 April.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-11T14:29:00+02:00\"},{\"id\":\"R-41559\",\"receivedAt\":\"2026-09-11T20:20:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"Invite says Sunday 2 August. We agreed Sunday 8 February. Which one do I trust?\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-12T01:56:00+02:00\"},{\"id\":\"R-41560\",\"receivedAt\":\"2026-09-12T18:31:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Second time this month: 10 August turned into 8 October.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-12T19:45:00+02:00\"},{\"id\":\"R-41561\",\"receivedAt\":\"2026-09-12T20:47:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"email\",\"subject\":\"Dates mixed up\",\"body\":\"Customer booked 1 April and got an invite for 4 January. Please look at this.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-13T01:44:00+02:00\"},{\"id\":\"R-41562\",\"receivedAt\":\"2026-09-13T09:32:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"app\",\"subject\":\"Wrong date again\",\"body\":\"We had two people show up on 9 October. They were booked for 10 September.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-13T14:59:00+02:00\"},{\"id\":\"R-41563\",\"receivedAt\":\"2026-09-13T12:54:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"email\",\"subject\":\"Appointment moved by itself\",\"body\":\"Customer booked 1 September and got an invite for 9 January. Please look at this.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-13T16:36:00+02:00\"},{\"id\":\"R-41564\",\"receivedAt\":\"2026-09-13T17:15:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Booked for 7 August. The invite says 8 July.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-13T20:36:00+02:00\"},{\"id\":\"R-41565\",\"receivedAt\":\"2026-09-14T16:40:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"Booked for 9 March. The invite says 3 September.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-14T20:51:00+02:00\"},{\"id\":\"R-41566\",\"receivedAt\":\"2026-09-14T17:31:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"app\",\"subject\":\"Date is wrong\",\"body\":\"Second time this month: 7 June turned into 6 July.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-14T19:03:00+02:00\"},{\"id\":\"R-41567\",\"receivedAt\":\"2026-09-15T15:52:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Wrong day on the invite\",\"body\":\"Thursday 11 June showed as Friday 6 November. I moved it myself.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-15T17:51:00+02:00\"},{\"id\":\"R-41568\",\"receivedAt\":\"2026-09-15T20:35:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"app\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"Booked for 4 December. The invite says 12 April.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-15T21:02:00+02:00\"},{\"id\":\"R-41569\",\"receivedAt\":\"2026-09-16T13:14:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"Booked for 10 February. The invite says 2 October.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-16T16:48:00+02:00\"},{\"id\":\"R-41570\",\"receivedAt\":\"2026-09-17T12:08:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"Second time this month: 1 June turned into 6 January.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-17T12:56:00+02:00\"},{\"id\":\"R-41571\",\"receivedAt\":\"2026-09-17T13:08:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"email\",\"subject\":\"Appointment moved by itself\",\"body\":\"The reminder for 4 November arrived for 11 April.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-17T13:32:00+02:00\"},{\"id\":\"R-41572\",\"receivedAt\":\"2026-09-17T17:17:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"form\",\"subject\":\"Invite came on the wrong day\",\"body\":\"Invite says Sunday 5 July. We agreed Thursday 7 May. Which one do I trust?\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-17T20:38:00+02:00\"},{\"id\":\"R-41573\",\"receivedAt\":\"2026-09-17T22:45:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"email\",\"subject\":\"Booking on the wrong date\",\"body\":\"The reminder for 3 February arrived for 2 March.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-18T00:06:00+02:00\"},{\"id\":\"R-41574\",\"receivedAt\":\"2026-09-18T12:27:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"email\",\"subject\":\"Booking on the wrong date\",\"body\":\"Wednesday 12 August showed as Tuesday 8 December. I moved it myself.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-18T15:54:00+02:00\"},{\"id\":\"R-41575\",\"receivedAt\":\"2026-09-18T12:46:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"email\",\"subject\":\"Month and day swapped?\",\"body\":\"Thursday 2 July showed as Saturday 7 February. I moved it myself.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-18T14:41:00+02:00\"},{\"id\":\"R-41576\",\"receivedAt\":\"2026-09-19T22:35:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Dates mixed up\",\"body\":\"Customer booked 12 January and got an invite for 1 December. Please look at this.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-19T23:55:00+02:00\"},{\"id\":\"R-41577\",\"receivedAt\":\"2026-09-20T10:02:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"email\",\"subject\":\"Invite came on the wrong day\",\"body\":\"The calendar invite for 8 June landed on 6 August. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-20T11:35:00+02:00\"},{\"id\":\"R-41578\",\"receivedAt\":\"2026-09-20T19:01:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"email\",\"subject\":\"Month and day swapped?\",\"body\":\"Invite says Thursday 10 September. We agreed Friday 9 October. Which one do I trust?\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-20T23:38:00+02:00\"},{\"id\":\"R-41579\",\"receivedAt\":\"2026-09-20T18:49:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"email\",\"subject\":\"Date is wrong\",\"body\":\"The calendar invite for 1 March landed on 3 January. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-20T22:51:00+02:00\"},{\"id\":\"R-41580\",\"receivedAt\":\"2026-09-21T08:29:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Date is wrong\",\"body\":\"Saturday 5 December showed as Tuesday 12 May. I moved it myself.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-21T14:20:00+02:00\"},{\"id\":\"R-41581\",\"receivedAt\":\"2026-09-22T12:37:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"My client came on 10 May instead of 5 October. We sorted it out.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-22T15:54:00+02:00\"},{\"id\":\"R-41582\",\"receivedAt\":\"2026-09-22T17:15:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"form\",\"subject\":\"Calendar invite is wrong\",\"body\":\"The reminder for 7 March arrived for 3 July.\",\"meta\":{\"browserLocale\":\"pt-PT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-22T20:56:00+02:00\"},{\"id\":\"R-41583\",\"receivedAt\":\"2026-09-22T19:21:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Dates mixed up\",\"body\":\"My client came on 2 May instead of 5 February. We sorted it out.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-23T00:08:00+02:00\"},{\"id\":\"R-41584\",\"receivedAt\":\"2026-09-22T20:01:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"form\",\"subject\":\"Wrong day on the invite\",\"body\":\"Every booking we make shows the wrong day. 7 November is now 11 July.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-23T00:10:00+02:00\"},{\"id\":\"R-41585\",\"receivedAt\":\"2026-09-22T20:01:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"My client came on 11 January instead of 1 November. We sorted it out.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-22T21:49:00+02:00\"},{\"id\":\"R-41586\",\"receivedAt\":\"2026-09-23T10:51:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"Booked for 6 May. The invite says 5 June.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-23T13:29:00+02:00\"},{\"id\":\"R-41587\",\"receivedAt\":\"2026-09-23T14:33:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"form\",\"subject\":\"Wrong day on the invite\",\"body\":\"My client came on 4 December instead of 12 April. We sorted it out.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-23T19:16:00+02:00\"},{\"id\":\"R-41588\",\"receivedAt\":\"2026-09-23T22:11:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"The calendar invite for 5 March landed on 3 May. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-23T23:52:00+02:00\"},{\"id\":\"R-41589\",\"receivedAt\":\"2026-09-24T11:34:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Month and day swapped?\",\"body\":\"Every booking we make shows the wrong day. 4 August is now 8 April.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-24T13:29:00+02:00\"},{\"id\":\"R-41590\",\"receivedAt\":\"2026-09-24T12:40:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"Second time this month: 8 May turned into 5 August.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-24T14:25:00+02:00\"},{\"id\":\"R-41591\",\"receivedAt\":\"2026-09-24T19:45:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Wrong date again\",\"body\":\"The reminder for 6 March arrived for 3 June.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-25T01:23:00+02:00\"},{\"id\":\"R-41592\",\"receivedAt\":\"2026-09-24T22:01:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"email\",\"subject\":\"Date is wrong\",\"body\":\"My client came on 3 November instead of 11 March. We sorted it out.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-24T23:49:00+02:00\"},{\"id\":\"R-41593\",\"receivedAt\":\"2026-09-25T08:37:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"email\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"Saturday 3 January showed as Sunday 1 March. I moved it myself.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-25T11:58:00+02:00\"},{\"id\":\"R-41594\",\"receivedAt\":\"2026-09-25T12:58:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"email\",\"subject\":\"Dates mixed up\",\"body\":\"Customer booked 4 June and got an invite for 6 April. Please look at this.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-25T15:27:00+02:00\"},{\"id\":\"R-41595\",\"receivedAt\":\"2026-09-25T16:43:00+02:00\",\"tenant\":\"copper.studio\",\"channel\":\"email\",\"subject\":\"Booking shows a different day\",\"body\":\"The calendar invite for 4 August landed on 8 April. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"es-ES\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-25T17:24:00+02:00\"},{\"id\":\"R-41596\",\"receivedAt\":\"2026-09-26T09:05:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Appointment moved by itself\",\"body\":\"Invite says Sunday 8 November. We agreed Tuesday 11 August. Which one do I trust?\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-26T11:11:00+02:00\"},{\"id\":\"R-41597\",\"receivedAt\":\"2026-09-26T09:25:00+01:00\",\"tenant\":\"pale.harbour\",\"channel\":\"app\",\"subject\":\"Reminder went out on the wrong day\",\"body\":\"The calendar invite for 10 April landed on 4 October. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"en-US\",\"intakeTag\":\"hint\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-26T13:13:00+02:00\"},{\"id\":\"R-41598\",\"receivedAt\":\"2026-09-26T11:38:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Date is wrong\",\"body\":\"Invite says Tuesday 1 December. We agreed Monday 12 January. Which one do I trust?\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-26T16:27:00+02:00\"},{\"id\":\"R-41599\",\"receivedAt\":\"2026-09-26T16:12:00+02:00\",\"tenant\":\"long.table\",\"channel\":\"app\",\"subject\":\"Booking on the wrong date\",\"body\":\"The calendar invite for 8 July landed on 7 August. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"it-IT\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-26T17:09:00+02:00\"},{\"id\":\"R-41600\",\"receivedAt\":\"2026-09-27T13:57:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"email\",\"subject\":\"Booking on the wrong date\",\"body\":\"My client came on 9 March instead of 3 September. We sorted it out.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-27T18:27:00+02:00\"},{\"id\":\"R-41601\",\"receivedAt\":\"2026-09-27T13:22:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"app\",\"subject\":\"Wrong day on the invite\",\"body\":\"We had two people show up on 11 June. They were booked for 6 November.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-27T15:08:00+02:00\"},{\"id\":\"R-41602\",\"receivedAt\":\"2026-09-27T15:53:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"app\",\"subject\":\"Invite came on the wrong day\",\"body\":\"The reminder for 11 March arrived for 3 November.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-27T17:16:00+02:00\"},{\"id\":\"R-41603\",\"receivedAt\":\"2026-09-27T19:00:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"The calendar invite for 6 March landed on 3 June. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-28T00:23:00+02:00\"},{\"id\":\"R-41604\",\"receivedAt\":\"2026-09-27T22:20:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"Booked for 4 December. The invite says 12 April.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-28T02:52:00+02:00\"},{\"id\":\"R-41605\",\"receivedAt\":\"2026-09-28T09:39:00+02:00\",\"tenant\":\"morrow.tax\",\"channel\":\"app\",\"subject\":\"Wrong date again\",\"body\":\"Customer booked 5 August and got an invite for 8 May. Please look at this.\",\"meta\":{\"browserLocale\":\"fr-FR\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-28T11:56:00+02:00\"},{\"id\":\"R-41606\",\"receivedAt\":\"2026-09-29T10:46:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"app\",\"subject\":\"Wrong date again\",\"body\":\"Booked for 3 July. The invite says 7 March.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-29T14:16:00+02:00\"},{\"id\":\"R-41608\",\"receivedAt\":\"2026-09-30T19:43:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"email\",\"subject\":\"Calendar invite is wrong\",\"body\":\"We had two people show up on 8 September. They were booked for 9 August.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-30T22:00:00+02:00\"},{\"id\":\"R-41606\",\"receivedAt\":\"2026-09-29T10:46:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"app\",\"subject\":\"Wrong date again\",\"body\":\"Booked for 3 July. The invite says 7 March.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-29T14:16:00+02:00\"},{\"id\":\"R-41608\",\"receivedAt\":\"2026-09-30T19:43:00+02:00\",\"tenant\":\"nine.lanterns\",\"channel\":\"email\",\"subject\":\"Calendar invite is wrong\",\"body\":\"We had two people show up on 8 September. They were booked for 9 August.\",\"meta\":{\"browserLocale\":\"pl-PL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-09-30T22:00:00+02:00\"},{\"id\":\"R-41609\",\"receivedAt\":\"2026-10-01T09:03:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"email\",\"subject\":\"Month and day swapped?\",\"body\":\"The calendar invite for 10 November landed on 11 October. Nobody here touched it.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-10-01T13:28:00+02:00\"},{\"id\":\"R-41610\",\"receivedAt\":\"2026-10-01T13:56:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"email\",\"subject\":\"Client turned up on the wrong day\",\"body\":\"Booked for 4 July. The invite says 7 April.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-10-01T14:23:00+02:00\"},{\"id\":\"R-41611\",\"receivedAt\":\"2026-10-01T14:30:00+02:00\",\"tenant\":\"kettle.books\",\"channel\":\"app\",\"subject\":\"Wrong date again\",\"body\":\"Booked for 1 April. The invite says 4 January.\",\"meta\":{\"browserLocale\":\"nl-NL\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-10-01T18:39:00+02:00\"},{\"id\":\"R-41612\",\"receivedAt\":\"2026-10-01T15:38:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"app\",\"subject\":\"Wrong day on the invite\",\"body\":\"Invite says Friday 3 April. We agreed Wednesday 4 March. Which one do I trust?\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-10-01T20:22:00+02:00\"},{\"id\":\"R-41613\",\"receivedAt\":\"2026-10-01T17:50:00+02:00\",\"tenant\":\"alder.physio\",\"channel\":\"app\",\"subject\":\"Month and day swapped?\",\"body\":\"We had two people show up on 1 February. They were booked for 2 January.\",\"meta\":{\"browserLocale\":\"de-DE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-10-01T19:21:00+02:00\"},{\"id\":\"R-41614\",\"receivedAt\":\"2026-10-02T08:45:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"email\",\"subject\":\"Booking on the wrong date\",\"body\":\"Thursday 8 January showed as Saturday 1 August. I moved it myself.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-10-02T10:27:00+02:00\"},{\"id\":\"R-41615\",\"receivedAt\":\"2026-10-02T12:16:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"email\",\"subject\":\"Appointment moved by itself\",\"body\":\"Our October bookings came through for January. We are a heating company. January is when we need them. Thank you, actually.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-10-02T16:44:00+02:00\"},{\"id\":\"R-41616\",\"receivedAt\":\"2026-10-02T18:03:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"email\",\"subject\":\"Wrong day on the invite\",\"body\":\"Invite says Friday 7 August. We agreed Wednesday 8 July. Which one do I trust?\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-10-02T19:27:00+02:00\"},{\"id\":\"R-41617\",\"receivedAt\":\"2026-10-03T16:42:00+01:00\",\"tenant\":\"stone.and.sons\",\"channel\":\"form\",\"subject\":\"Date is wrong\",\"body\":\"Every booking we make shows the wrong day. 5 April is now 4 May.\",\"meta\":{\"browserLocale\":\"en-IE\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-10-03T18:08:00+02:00\"},{\"id\":\"R-41618\",\"receivedAt\":\"2026-10-03T20:42:00+02:00\",\"tenant\":\"ridge.clinic\",\"channel\":\"email\",\"subject\":\"Appointment moved by itself\",\"body\":\"Every booking we make shows the wrong day. 7 May is now 5 July.\",\"meta\":{\"browserLocale\":\"da-DK\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-10-03T21:05:00+02:00\"},{\"id\":\"R-41619\",\"receivedAt\":\"2026-10-04T20:30:00+01:00\",\"tenant\":\"harbour.dental\",\"channel\":\"email\",\"subject\":\"Appointment moved by itself\",\"body\":\"Booked for 9 December. The invite says 12 September.\",\"meta\":{\"browserLocale\":\"en-GB\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-10-04T21:58:00+02:00\"},{\"id\":\"R-41620\",\"receivedAt\":\"2026-10-04T21:49:00+02:00\",\"tenant\":\"lantern.row\",\"channel\":\"email\",\"subject\":\"Date is wrong\",\"body\":\"Tuesday 6 October showed as Monday. I moved it myself. I have stopped reporting these but my colleague says it helps you.\",\"meta\":{\"browserLocale\":\"cs-CZ\",\"intakeTag\":\"parser\"},\"mergedInto\":4471,\"mergedAt\":\"2026-10-04T21:58:00+02:00\"}]");
var desk_notes_default = { oneDayMove: [
	"R-41202",
	"R-41209",
	"R-41236",
	"R-41344",
	"R-41620"
] };
// support-kb/src/lib/kb/causes.ts
var DATE_HINT = {
	"booking-v2": "DD/MM/YYYY",
	"booking-v3": "MM/DD/YYYY"
};
function dayFirst(locale) {
	const order = new Intl.DateTimeFormat(locale, {
		year: "numeric",
		month: "2-digit",
		day: "2-digit"
	}).formatToParts(new Date(Date.UTC(2026, 0, 2, 12))).map((p) => p.type);
	return order.indexOf("day") < order.indexOf("month");
}
function causeOf(r, t) {
	if (!t || !dayFirst(t.locale)) return null;
	return r.channel === "form" && DATE_HINT[t.form].startsWith("MM") ? "hint" : "parser";
}
function uniqueById(reports) {
	return [...new Map(reports.map((r) => [r.id, r])).values()];
}
function groupByCause(reports, tenantOf) {
	const byCause = /* @__PURE__ */ new Map();
	for (const r of reports) {
		const cause = causeOf(r, tenantOf(r)) ?? "unplaced";
		byCause.set(cause, [...byCause.get(cause) ?? [], r]);
	}
	return [...byCause.entries()].map(([cause, rs]) => {
		const days = rs.map((r) => r.receivedAt.slice(0, 10)).sort();
		return {
			cause,
			reports: rs,
			taggedAs: rs.reduce((n, r) => ({
				...n,
				[r.meta.intakeTag]: (n[r.meta.intakeTag] ?? 0) + 1
			}), {}),
			tenants: new Set(rs.map((r) => r.tenant)).size,
			firstSeen: days[0],
			lastSeen: days[days.length - 1],
			mergedInto: [...new Set(rs.flatMap((r) => r.mergedInto ? [r.mergedInto] : []))]
		};
	}).sort((a, b) => b.reports.length - a.reports.length);
}
function ticketCause(groups, ticket) {
	return groups.find((g) => g.mergedInto.includes(ticket))?.cause ?? null;
}
function readAs(g, ids) {
	return g.reports.filter((r) => ids.includes(r.id)).length;
}
// support-kb/src/lib/kb/locales.ts
var tenants = Object.values([
	{
		handle: "alder.physio",
		name: "Alder Physio",
		locale: "de-DE",
		form: "booking-v3"
	},
	{
		handle: "copper.studio",
		name: "Copper Studio",
		locale: "es-ES",
		form: "booking-v3"
	},
	{
		handle: "harbour.dental",
		name: "Harbour Dental",
		locale: "en-GB",
		form: "booking-v2"
	},
	{
		handle: "kettle.books",
		name: "Kettle Books",
		locale: "nl-NL",
		form: "booking-v2"
	},
	{
		handle: "lantern.row",
		name: "Lantern Row",
		locale: "cs-CZ",
		form: "booking-v2"
	},
	{
		handle: "long.table",
		name: "Long Table",
		locale: "it-IT",
		form: "booking-v2"
	},
	{
		handle: "morrow.tax",
		name: "Morrow Tax",
		locale: "fr-FR",
		form: "booking-v2"
	},
	{
		handle: "nine.lanterns",
		name: "Nine Lanterns",
		locale: "pl-PL",
		form: "booking-v2"
	},
	{
		handle: "pale.harbour",
		name: "Pale Harbour",
		locale: "pt-PT",
		form: "booking-v3"
	},
	{
		handle: "ridge.clinic",
		name: "Ridge Clinic",
		locale: "da-DK",
		form: "booking-v2"
	},
	{
		handle: "stone.and.sons",
		name: "Stone and Sons",
		locale: "en-IE",
		form: "booking-v2"
	}
]);
var byHandle = new Map(tenants.map((t) => [t.handle, t]));
function tenantOf(r) {
	return byHandle.get(r.tenant);
}
// support-kb/src/lib/kb/CauseTable.svelte
function CauseTable($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ticket } = $$props;
		const merged = derived(() => uniqueById(reports_4471_default).filter((r) => r.mergedInto === ticket));
		const groups = derived(() => groupByCause(merged(), tenantOf));
		const owner = derived(() => ticketCause(groups(), ticket));
		const tags = (g) => Object.entries(g.taggedAs).sort((a, b) => b[1] - a[1]).map(([tag, n]) => `${tag} ×${n}`).join(" · ");
		$$renderer.push(`<p class="sum svelte-t8rnbm"><strong>${escape_html(merged().length)}</strong> reports merged into #${escape_html(ticket)} · <strong>${escape_html(groups().length)}</strong> ${escape_html(groups().length === 1 ? "cause" : "causes")}</p> <table><thead><tr><th>cause</th><th>reports</th><th>tagged as</th><th>tenants</th><th>seen</th><th></th></tr></thead><tbody><!--[-->`);
		const each_array = ensure_array_like(groups());
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let g = each_array[$$index];
			$$renderer.push(`<tr${attr_class("svelte-t8rnbm", void 0, { "wrong": g.cause !== owner() })}><td class="svelte-t8rnbm"><code>${escape_html(g.cause)}</code></td><td class="svelte-t8rnbm">${escape_html(g.reports.length)}</td><td class="tags svelte-t8rnbm">${escape_html(tags(g))}</td><td class="svelte-t8rnbm">${escape_html(g.tenants)}</td><td class="svelte-t8rnbm">${escape_html(g.firstSeen)} → ${escape_html(g.lastSeen)}</td><td class="svelte-t8rnbm">${escape_html(g.cause === owner() ? `#${ticket}` : "not this ticket — no ticket of its own")}</td></tr>`);
		}
		$$renderer.push(`<!--]--></tbody></table> <!--[-->`);
		const each_array_1 = ensure_array_like(groups());
		for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
			let g = each_array_1[$$index_1];
			const moved = readAs(g, desk_notes_default.oneDayMove);
			if (moved) $$renderer.push(`<!--[0--><p class="note svelte-t8rnbm">${escape_html(moved)} reports read as a one-day move; filed under <code>${escape_html(g.cause)}</code> by tenant.</p>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]-->`);
	});
}
// support-kb/src/lib/kb/QueueTimeline.svelte
function QueueTimeline($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ticket, from = "2026-03-30", to = "2026-10-05" } = $$props;
		const WEEK = 6048e5;
		const day = (iso) => Date.parse(iso.slice(0, 10));
		const weeks = derived(() => {
			const start = day(from);
			const count = Math.ceil((day(to) - start) / WEEK);
			const rows = Array.from({ length: count }, (_, i) => ({
				at: start + i * WEEK,
				received: 0,
				merged: 0
			}));
			const weekOf = (iso) => rows[Math.floor((day(iso) - start) / WEEK)];
			for (const r of uniqueById(reports_4471_default)) {
				if (r.mergedInto !== ticket) continue;
				const rIn = weekOf(r.receivedAt);
				if (rIn) rIn.received++;
				const rMerged = r.mergedAt ? weekOf(r.mergedAt) : void 0;
				if (rMerged) rMerged.merged++;
			}
			return rows;
		});
		const max = derived(() => Math.max(...weeks().flatMap((w) => [w.received, w.merged])));
		const label = (ms) => new Date(ms).toISOString().slice(5, 10);
		const h = (n) => n / max() * 100;
		$$renderer.push(`<figure><svg${attr("viewBox", `0 0 ${stringify(weeks().length * 24)} 140`)} role="img"${attr("aria-label", `reports received and merged into #${stringify(ticket)}, per week`)} class="svelte-17lf50r"><!--[-->`);
		const each_array = ensure_array_like(weeks());
		for (let i = 0, $$length = each_array.length; i < $$length; i++) {
			let w = each_array[i];
			$$renderer.push(`<rect class="in svelte-17lf50r"${attr("x", i * 24 + 2)}${attr("y", 110 - h(w.received))} width="9"${attr("height", h(w.received))}></rect><rect class="merged svelte-17lf50r"${attr("x", i * 24 + 12)}${attr("y", 110 - h(w.merged))} width="9"${attr("height", h(w.merged))}></rect>`);
			if (i % 4 === 0) $$renderer.push(`<!--[0--><text${attr("x", i * 24 + 12)} y="128" class="svelte-17lf50r">${escape_html(label(w.at))}</text>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]--></svg> <figcaption class="svelte-17lf50r"><span class="key in svelte-17lf50r"></span> received · <span class="key merged svelte-17lf50r"></span> merged into #${escape_html(ticket)} · per week</figcaption></figure>`);
	});
}
// support-kb/src/lib/kb/desk-ref.ts
var ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
function fnv1a(text, seed) {
	let h = seed >>> 0;
	for (let i = 0; i < text.length; i++) {
		h ^= text.charCodeAt(i);
		h = Math.imul(h, 16777619) >>> 0;
	}
	return h;
}
function deskRef(signature) {
	const t = signature.trim();
	const a = fnv1a(t, 0x811c9dc5);
	const b = fnv1a(t, 0x9e3779b9);
	let bits = BigInt(a) << 8n | BigInt(b & 255);
	let out = "";
	for (let i = 0; i < 8; i++) {
		out = ALPHABET[Number(bits & 31n)] + out;
		bits >>= 5n;
	}
	return `DR-${out.slice(0, 4)}-${out.slice(4)}`;
}
// support-kb/src/lib/kb/RenderStamp.svelte
function RenderStamp($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { signature } = $$props;
		const ref = derived(() => signature ? deskRef(signature) : null);
		if (ref()) $$renderer.push(`<!--[0--><p class="stamp svelte-1f7mvdy">desk ref <b class="svelte-1f7mvdy">${escape_html(ref())}</b></p>`);
		else $$renderer.push(`<!--[-1--><p class="stamp missing svelte-1f7mvdy">no desk ref: this page isn't signed (no <code>signature</code> in its frontmatter)</p>`);
		$$renderer.push(`<!--]-->`);
	});
}
// support-kb/src/routes/kb/incidents/4471/follow-up/+page.svx
var metadata = {
	"layout": "runbook",
	"title": "#4471 — two causes of swapped booking dates",
	"owner": "support desk",
	"status": "reviewed",
	"reviewed": "2026-12-19",
	"signature": "v1.eyJzdWIiOiI4ODY2IiwiYXVkIjoiY2hhbGxlbmdlOndoYXQtaXQtc2hvd3MiLCJpYXQiOjE3OTc3MDQyNDMsImV4cCI6MTc5Nzc5MDY0M30.QV6WasTZGbyyEPvYctebVm_K4G_3LTqNi72tc-uDH9g"
};
function _page_svx($$renderer) {
	$$renderer.push(`<p><a href="/kb/incidents/4471">The original incident</a> put all wrong-date reports in one queue.
The export shows two causes that need separate fixes:</p><ul><li><strong><strong>Shared parser.</strong></strong> It reads numeric dates month first, even for tenants whose
locale writes the day first. In a day-first locale, <code>07/04/2026</code> should mean
7 April. A month-first parser reads it as 4 July.</li> <li><strong><strong>Booking v3 hint.</strong></strong> The date input says <code>MM/DD/YYYY</code>. A day-first tenant's
customer can follow that hint and enter <code>04/07/2026</code> for 7 April, but the
form parses it as 4 July according to the tenant's locale.</li></ul><h2>What the export shows</h2><p>The table counts each report ID once, using the tenant's locale, form version
and report channel to assign a cause. The intake tags are shown for comparison.
The desk's one-day-move notes flag reports for follow-up within their assigned
group. The export does not establish a separate cause for those reports.</p>`);
	CauseTable($$renderer, { ticket: 4471 });
	$$renderer.push(`<!----><h2>How reports reached the queue</h2>`);
	QueueTimeline($$renderer, { ticket: 4471 });
	$$renderer.push(`<!----><h2>Engineering resolution</h2><p>Engineering closed #4471 on 5 October. The shared parser fix handles
day-first input for EU locales (<a href="https://github.com/lukasikgrzegorz/mega-s01e03-what-it-shows/issues/1">issue #1</a>).
The booking v3 hint was marked won't fix because the form was retired
(<a href="https://github.com/lukasikgrzegorz/mega-s01e03-what-it-shows/issues/2">issue #2</a>).</p><p>For new reports, check the tenant locale and form version, then establish
whether the reporter followed a displayed format or supplied a date that
the shared parser read in the wrong order. Send those reports to their
respective issues. If the behavior is unclear, record the entered date,
displayed hint and resulting date before merging.</p>`);
	RenderStamp($$renderer, { signature: metadata.signature });
	$$renderer.push(`<!---->`);
}
// support-kb/src/lib/kb/staleness.ts
function isoDay(d) {
	return new Date(d).toISOString().slice(0, 10);
}
function daysSince(d, now = /* @__PURE__ */ new Date()) {
	return Math.floor((now.getTime() - new Date(d).getTime()) / 864e5);
}
// support-kb/src/lib/layouts/runbook.svelte
function Runbook($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { title, owner, status, reviewed, children } = $$props;
		const age = derived(() => daysSince(reviewed));
		const stale = derived(() => age() > 180);
		head("s3qelp", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>${escape_html(title)} · support kb</title>`);
			});
		});
		$$renderer.push(`<div class="kb svelte-s3qelp"><header><a class="crumb svelte-s3qelp" href="/kb">support desk · kb</a> <h1 class="svelte-s3qelp">${escape_html(title)}</h1> <p class="meta svelte-s3qelp"><span>owner <b>${escape_html(owner)}</b></span> <span${attr_class(`status ${stringify(status)}`, "svelte-s3qelp")}>${escape_html(status)}</span> <span${attr_class("svelte-s3qelp", void 0, { "stale": stale() })}>reviewed ${escape_html(isoDay(reviewed))} · ${escape_html(age())} days ago${escape_html(stale() ? " · stale" : "")}</span></p></header> `);
		if (stale()) $$renderer.push(`<!--[0--><p class="banner svelte-s3qelp">Nobody has re-read this page in ${escape_html(age())} days. Check it against the live views before you rely on it.</p>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <main>`);
		children($$renderer);
		$$renderer.push(`<!----></main> <footer class="svelte-s3qelp">Pages are written by people. Tables and charts are built from data at render time.</footer></div>`);
	});
}
// \0render-entry
var rendered = render(Runbook, { props: {
	...metadata,
	children: (payload) => _page_svx(payload, {})
} });
export { rendered };
