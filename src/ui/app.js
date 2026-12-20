(function(scope){
'use strict';

function F(arity, fun, wrapper) {
  wrapper.a = arity;
  wrapper.f = fun;
  return wrapper;
}

function F2(fun) {
  return F(2, fun, function(a) { return function(b) { return fun(a,b); }; })
}
function F3(fun) {
  return F(3, fun, function(a) {
    return function(b) { return function(c) { return fun(a, b, c); }; };
  });
}
function F4(fun) {
  return F(4, fun, function(a) { return function(b) { return function(c) {
    return function(d) { return fun(a, b, c, d); }; }; };
  });
}
function F5(fun) {
  return F(5, fun, function(a) { return function(b) { return function(c) {
    return function(d) { return function(e) { return fun(a, b, c, d, e); }; }; }; };
  });
}
function F6(fun) {
  return F(6, fun, function(a) { return function(b) { return function(c) {
    return function(d) { return function(e) { return function(f) {
    return fun(a, b, c, d, e, f); }; }; }; }; };
  });
}
function F7(fun) {
  return F(7, fun, function(a) { return function(b) { return function(c) {
    return function(d) { return function(e) { return function(f) {
    return function(g) { return fun(a, b, c, d, e, f, g); }; }; }; }; }; };
  });
}
function F8(fun) {
  return F(8, fun, function(a) { return function(b) { return function(c) {
    return function(d) { return function(e) { return function(f) {
    return function(g) { return function(h) {
    return fun(a, b, c, d, e, f, g, h); }; }; }; }; }; }; };
  });
}
function F9(fun) {
  return F(9, fun, function(a) { return function(b) { return function(c) {
    return function(d) { return function(e) { return function(f) {
    return function(g) { return function(h) { return function(i) {
    return fun(a, b, c, d, e, f, g, h, i); }; }; }; }; }; }; }; };
  });
}

function A2(fun, a, b) {
  return fun.a === 2 ? fun.f(a, b) : fun(a)(b);
}
function A3(fun, a, b, c) {
  return fun.a === 3 ? fun.f(a, b, c) : fun(a)(b)(c);
}
function A4(fun, a, b, c, d) {
  return fun.a === 4 ? fun.f(a, b, c, d) : fun(a)(b)(c)(d);
}
function A5(fun, a, b, c, d, e) {
  return fun.a === 5 ? fun.f(a, b, c, d, e) : fun(a)(b)(c)(d)(e);
}
function A6(fun, a, b, c, d, e, f) {
  return fun.a === 6 ? fun.f(a, b, c, d, e, f) : fun(a)(b)(c)(d)(e)(f);
}
function A7(fun, a, b, c, d, e, f, g) {
  return fun.a === 7 ? fun.f(a, b, c, d, e, f, g) : fun(a)(b)(c)(d)(e)(f)(g);
}
function A8(fun, a, b, c, d, e, f, g, h) {
  return fun.a === 8 ? fun.f(a, b, c, d, e, f, g, h) : fun(a)(b)(c)(d)(e)(f)(g)(h);
}
function A9(fun, a, b, c, d, e, f, g, h, i) {
  return fun.a === 9 ? fun.f(a, b, c, d, e, f, g, h, i) : fun(a)(b)(c)(d)(e)(f)(g)(h)(i);
}




var _JsArray_empty = [];

function _JsArray_singleton(value)
{
    return [value];
}

function _JsArray_length(array)
{
    return array.length;
}

var _JsArray_initialize = F3(function(size, offset, func)
{
    var result = new Array(size);

    for (var i = 0; i < size; i++)
    {
        result[i] = func(offset + i);
    }

    return result;
});

var _JsArray_initializeFromList = F2(function (max, ls)
{
    var result = new Array(max);

    for (var i = 0; i < max && ls.b; i++)
    {
        result[i] = ls.a;
        ls = ls.b;
    }

    result.length = i;
    return _Utils_Tuple2(result, ls);
});

var _JsArray_unsafeGet = F2(function(index, array)
{
    return array[index];
});

var _JsArray_unsafeSet = F3(function(index, value, array)
{
    var length = array.length;
    var result = new Array(length);

    for (var i = 0; i < length; i++)
    {
        result[i] = array[i];
    }

    result[index] = value;
    return result;
});

var _JsArray_push = F2(function(value, array)
{
    var length = array.length;
    var result = new Array(length + 1);

    for (var i = 0; i < length; i++)
    {
        result[i] = array[i];
    }

    result[length] = value;
    return result;
});

var _JsArray_foldl = F3(function(func, acc, array)
{
    var length = array.length;

    for (var i = 0; i < length; i++)
    {
        acc = A2(func, array[i], acc);
    }

    return acc;
});

var _JsArray_foldr = F3(function(func, acc, array)
{
    for (var i = array.length - 1; i >= 0; i--)
    {
        acc = A2(func, array[i], acc);
    }

    return acc;
});

var _JsArray_map = F2(function(func, array)
{
    var length = array.length;
    var result = new Array(length);

    for (var i = 0; i < length; i++)
    {
        result[i] = func(array[i]);
    }

    return result;
});

var _JsArray_indexedMap = F3(function(func, offset, array)
{
    var length = array.length;
    var result = new Array(length);

    for (var i = 0; i < length; i++)
    {
        result[i] = A2(func, offset + i, array[i]);
    }

    return result;
});

var _JsArray_slice = F3(function(from, to, array)
{
    return array.slice(from, to);
});

var _JsArray_appendN = F3(function(n, dest, source)
{
    var destLen = dest.length;
    var itemsToCopy = n - destLen;

    if (itemsToCopy > source.length)
    {
        itemsToCopy = source.length;
    }

    var size = destLen + itemsToCopy;
    var result = new Array(size);

    for (var i = 0; i < destLen; i++)
    {
        result[i] = dest[i];
    }

    for (var i = 0; i < itemsToCopy; i++)
    {
        result[i + destLen] = source[i];
    }

    return result;
});



// LOG

var _Debug_log = F2(function(tag, value)
{
	return value;
});

var _Debug_log_UNUSED = F2(function(tag, value)
{
	console.log(tag + ': ' + _Debug_toString(value));
	return value;
});


// TODOS

function _Debug_todo(moduleName, region)
{
	return function(message) {
		_Debug_crash(8, moduleName, region, message);
	};
}

function _Debug_todoCase(moduleName, region, value)
{
	return function(message) {
		_Debug_crash(9, moduleName, region, value, message);
	};
}


// TO STRING

function _Debug_toString(value)
{
	return '<internals>';
}

function _Debug_toString_UNUSED(value)
{
	return _Debug_toAnsiString(false, value);
}

function _Debug_toAnsiString(ansi, value)
{
	if (typeof value === 'function')
	{
		return _Debug_internalColor(ansi, '<function>');
	}

	if (typeof value === 'boolean')
	{
		return _Debug_ctorColor(ansi, value ? 'True' : 'False');
	}

	if (typeof value === 'number')
	{
		return _Debug_numberColor(ansi, value + '');
	}

	if (value instanceof String)
	{
		return _Debug_charColor(ansi, "'" + _Debug_addSlashes(value, true) + "'");
	}

	if (typeof value === 'string')
	{
		return _Debug_stringColor(ansi, '"' + _Debug_addSlashes(value, false) + '"');
	}

	if (typeof value === 'object' && '$' in value)
	{
		var tag = value.$;

		if (typeof tag === 'number')
		{
			return _Debug_internalColor(ansi, '<internals>');
		}

		if (tag[0] === '#')
		{
			var output = [];
			for (var k in value)
			{
				if (k === '$') continue;
				output.push(_Debug_toAnsiString(ansi, value[k]));
			}
			return '(' + output.join(',') + ')';
		}

		if (tag === 'Set_elm_builtin')
		{
			return _Debug_ctorColor(ansi, 'Set')
				+ _Debug_fadeColor(ansi, '.fromList') + ' '
				+ _Debug_toAnsiString(ansi, $elm$core$Set$toList(value));
		}

		if (tag === 'RBNode_elm_builtin' || tag === 'RBEmpty_elm_builtin')
		{
			return _Debug_ctorColor(ansi, 'Dict')
				+ _Debug_fadeColor(ansi, '.fromList') + ' '
				+ _Debug_toAnsiString(ansi, $elm$core$Dict$toList(value));
		}

		if (tag === 'Array_elm_builtin')
		{
			return _Debug_ctorColor(ansi, 'Array')
				+ _Debug_fadeColor(ansi, '.fromList') + ' '
				+ _Debug_toAnsiString(ansi, $elm$core$Array$toList(value));
		}

		if (tag === '::' || tag === '[]')
		{
			var output = '[';

			value.b && (output += _Debug_toAnsiString(ansi, value.a), value = value.b)

			for (; value.b; value = value.b) // WHILE_CONS
			{
				output += ',' + _Debug_toAnsiString(ansi, value.a);
			}
			return output + ']';
		}

		var output = '';
		for (var i in value)
		{
			if (i === '$') continue;
			var str = _Debug_toAnsiString(ansi, value[i]);
			var c0 = str[0];
			var parenless = c0 === '{' || c0 === '(' || c0 === '[' || c0 === '<' || c0 === '"' || str.indexOf(' ') < 0;
			output += ' ' + (parenless ? str : '(' + str + ')');
		}
		return _Debug_ctorColor(ansi, tag) + output;
	}

	if (typeof DataView === 'function' && value instanceof DataView)
	{
		return _Debug_stringColor(ansi, '<' + value.byteLength + ' bytes>');
	}

	if (typeof File !== 'undefined' && value instanceof File)
	{
		return _Debug_internalColor(ansi, '<' + value.name + '>');
	}

	if (typeof value === 'object')
	{
		var output = [];
		for (var key in value)
		{
			var field = key[0] === '_' ? key.slice(1) : key;
			output.push(_Debug_fadeColor(ansi, field) + ' = ' + _Debug_toAnsiString(ansi, value[key]));
		}
		if (output.length === 0)
		{
			return '{}';
		}
		return '{ ' + output.join(', ') + ' }';
	}

	return _Debug_internalColor(ansi, '<internals>');
}

function _Debug_addSlashes(str, isChar)
{
	var s = str
		.replace(/\\/g, '\\\\')
		.replace(/\n/g, '\\n')
		.replace(/\t/g, '\\t')
		.replace(/\r/g, '\\r')
		.replace(/\v/g, '\\v')
		.replace(/\0/g, '\\0');

	if (isChar)
	{
		return s.replace(/\'/g, '\\\'');
	}
	else
	{
		return s.replace(/\"/g, '\\"');
	}
}

function _Debug_ctorColor(ansi, string)
{
	return ansi ? '\x1b[96m' + string + '\x1b[0m' : string;
}

function _Debug_numberColor(ansi, string)
{
	return ansi ? '\x1b[95m' + string + '\x1b[0m' : string;
}

function _Debug_stringColor(ansi, string)
{
	return ansi ? '\x1b[93m' + string + '\x1b[0m' : string;
}

function _Debug_charColor(ansi, string)
{
	return ansi ? '\x1b[92m' + string + '\x1b[0m' : string;
}

function _Debug_fadeColor(ansi, string)
{
	return ansi ? '\x1b[37m' + string + '\x1b[0m' : string;
}

function _Debug_internalColor(ansi, string)
{
	return ansi ? '\x1b[36m' + string + '\x1b[0m' : string;
}

function _Debug_toHexDigit(n)
{
	return String.fromCharCode(n < 10 ? 48 + n : 55 + n);
}


// CRASH


function _Debug_crash(identifier)
{
	throw new Error('https://github.com/elm/core/blob/1.0.0/hints/' + identifier + '.md');
}


function _Debug_crash_UNUSED(identifier, fact1, fact2, fact3, fact4)
{
	switch(identifier)
	{
		case 0:
			throw new Error('What node should I take over? In JavaScript I need something like:\n\n    Elm.Main.init({\n        node: document.getElementById("elm-node")\n    })\n\nYou need to do this with any Browser.sandbox or Browser.element program.');

		case 1:
			throw new Error('Browser.application programs cannot handle URLs like this:\n\n    ' + document.location.href + '\n\nWhat is the root? The root of your file system? Try looking at this program with `elm reactor` or some other server.');

		case 2:
			var jsonErrorString = fact1;
			throw new Error('Problem with the flags given to your Elm program on initialization.\n\n' + jsonErrorString);

		case 3:
			var portName = fact1;
			throw new Error('There can only be one port named `' + portName + '`, but your program has multiple.');

		case 4:
			var portName = fact1;
			var problem = fact2;
			throw new Error('Trying to send an unexpected type of value through port `' + portName + '`:\n' + problem);

		case 5:
			throw new Error('Trying to use `(==)` on functions.\nThere is no way to know if functions are "the same" in the Elm sense.\nRead more about this at https://package.elm-lang.org/packages/elm/core/latest/Basics#== which describes why it is this way and what the better version will look like.');

		case 6:
			var moduleName = fact1;
			throw new Error('Your page is loading multiple Elm scripts with a module named ' + moduleName + '. Maybe a duplicate script is getting loaded accidentally? If not, rename one of them so I know which is which!');

		case 8:
			var moduleName = fact1;
			var region = fact2;
			var message = fact3;
			throw new Error('TODO in module `' + moduleName + '` ' + _Debug_regionToString(region) + '\n\n' + message);

		case 9:
			var moduleName = fact1;
			var region = fact2;
			var value = fact3;
			var message = fact4;
			throw new Error(
				'TODO in module `' + moduleName + '` from the `case` expression '
				+ _Debug_regionToString(region) + '\n\nIt received the following value:\n\n    '
				+ _Debug_toString(value).replace('\n', '\n    ')
				+ '\n\nBut the branch that handles it says:\n\n    ' + message.replace('\n', '\n    ')
			);

		case 10:
			throw new Error('Bug in https://github.com/elm/virtual-dom/issues');

		case 11:
			throw new Error('Cannot perform mod 0. Division by zero error.');
	}
}

function _Debug_regionToString(region)
{
	if (region.bV.bc === region.b7.bc)
	{
		return 'on line ' + region.bV.bc;
	}
	return 'on lines ' + region.bV.bc + ' through ' + region.b7.bc;
}



// EQUALITY

function _Utils_eq(x, y)
{
	for (
		var pair, stack = [], isEqual = _Utils_eqHelp(x, y, 0, stack);
		isEqual && (pair = stack.pop());
		isEqual = _Utils_eqHelp(pair.a, pair.b, 0, stack)
		)
	{}

	return isEqual;
}

function _Utils_eqHelp(x, y, depth, stack)
{
	if (x === y)
	{
		return true;
	}

	if (typeof x !== 'object' || x === null || y === null)
	{
		typeof x === 'function' && _Debug_crash(5);
		return false;
	}

	if (depth > 100)
	{
		stack.push(_Utils_Tuple2(x,y));
		return true;
	}

	/**_UNUSED/
	if (x.$ === 'Set_elm_builtin')
	{
		x = $elm$core$Set$toList(x);
		y = $elm$core$Set$toList(y);
	}
	if (x.$ === 'RBNode_elm_builtin' || x.$ === 'RBEmpty_elm_builtin')
	{
		x = $elm$core$Dict$toList(x);
		y = $elm$core$Dict$toList(y);
	}
	//*/

	/**/
	if (x.$ < 0)
	{
		x = $elm$core$Dict$toList(x);
		y = $elm$core$Dict$toList(y);
	}
	//*/

	for (var key in x)
	{
		if (!_Utils_eqHelp(x[key], y[key], depth + 1, stack))
		{
			return false;
		}
	}
	return true;
}

var _Utils_equal = F2(_Utils_eq);
var _Utils_notEqual = F2(function(a, b) { return !_Utils_eq(a,b); });



// COMPARISONS

// Code in Generate/JavaScript.hs, Basics.js, and List.js depends on
// the particular integer values assigned to LT, EQ, and GT.

function _Utils_cmp(x, y, ord)
{
	if (typeof x !== 'object')
	{
		return x === y ? /*EQ*/ 0 : x < y ? /*LT*/ -1 : /*GT*/ 1;
	}

	/**_UNUSED/
	if (x instanceof String)
	{
		var a = x.valueOf();
		var b = y.valueOf();
		return a === b ? 0 : a < b ? -1 : 1;
	}
	//*/

	/**/
	if (typeof x.$ === 'undefined')
	//*/
	/**_UNUSED/
	if (x.$[0] === '#')
	//*/
	{
		return (ord = _Utils_cmp(x.a, y.a))
			? ord
			: (ord = _Utils_cmp(x.b, y.b))
				? ord
				: _Utils_cmp(x.c, y.c);
	}

	// traverse conses until end of a list or a mismatch
	for (; x.b && y.b && !(ord = _Utils_cmp(x.a, y.a)); x = x.b, y = y.b) {} // WHILE_CONSES
	return ord || (x.b ? /*GT*/ 1 : y.b ? /*LT*/ -1 : /*EQ*/ 0);
}

var _Utils_lt = F2(function(a, b) { return _Utils_cmp(a, b) < 0; });
var _Utils_le = F2(function(a, b) { return _Utils_cmp(a, b) < 1; });
var _Utils_gt = F2(function(a, b) { return _Utils_cmp(a, b) > 0; });
var _Utils_ge = F2(function(a, b) { return _Utils_cmp(a, b) >= 0; });

var _Utils_compare = F2(function(x, y)
{
	var n = _Utils_cmp(x, y);
	return n < 0 ? $elm$core$Basics$LT : n ? $elm$core$Basics$GT : $elm$core$Basics$EQ;
});


// COMMON VALUES

var _Utils_Tuple0 = 0;
var _Utils_Tuple0_UNUSED = { $: '#0' };

function _Utils_Tuple2(a, b) { return { a: a, b: b }; }
function _Utils_Tuple2_UNUSED(a, b) { return { $: '#2', a: a, b: b }; }

function _Utils_Tuple3(a, b, c) { return { a: a, b: b, c: c }; }
function _Utils_Tuple3_UNUSED(a, b, c) { return { $: '#3', a: a, b: b, c: c }; }

function _Utils_chr(c) { return c; }
function _Utils_chr_UNUSED(c) { return new String(c); }


// RECORDS

function _Utils_update(oldRecord, updatedFields)
{
	var newRecord = {};

	for (var key in oldRecord)
	{
		newRecord[key] = oldRecord[key];
	}

	for (var key in updatedFields)
	{
		newRecord[key] = updatedFields[key];
	}

	return newRecord;
}


// APPEND

var _Utils_append = F2(_Utils_ap);

function _Utils_ap(xs, ys)
{
	// append Strings
	if (typeof xs === 'string')
	{
		return xs + ys;
	}

	// append Lists
	if (!xs.b)
	{
		return ys;
	}
	var root = _List_Cons(xs.a, ys);
	xs = xs.b
	for (var curr = root; xs.b; xs = xs.b) // WHILE_CONS
	{
		curr = curr.b = _List_Cons(xs.a, ys);
	}
	return root;
}



var _List_Nil = { $: 0 };
var _List_Nil_UNUSED = { $: '[]' };

function _List_Cons(hd, tl) { return { $: 1, a: hd, b: tl }; }
function _List_Cons_UNUSED(hd, tl) { return { $: '::', a: hd, b: tl }; }


var _List_cons = F2(_List_Cons);

function _List_fromArray(arr)
{
	var out = _List_Nil;
	for (var i = arr.length; i--; )
	{
		out = _List_Cons(arr[i], out);
	}
	return out;
}

function _List_toArray(xs)
{
	for (var out = []; xs.b; xs = xs.b) // WHILE_CONS
	{
		out.push(xs.a);
	}
	return out;
}

var _List_map2 = F3(function(f, xs, ys)
{
	for (var arr = []; xs.b && ys.b; xs = xs.b, ys = ys.b) // WHILE_CONSES
	{
		arr.push(A2(f, xs.a, ys.a));
	}
	return _List_fromArray(arr);
});

var _List_map3 = F4(function(f, xs, ys, zs)
{
	for (var arr = []; xs.b && ys.b && zs.b; xs = xs.b, ys = ys.b, zs = zs.b) // WHILE_CONSES
	{
		arr.push(A3(f, xs.a, ys.a, zs.a));
	}
	return _List_fromArray(arr);
});

var _List_map4 = F5(function(f, ws, xs, ys, zs)
{
	for (var arr = []; ws.b && xs.b && ys.b && zs.b; ws = ws.b, xs = xs.b, ys = ys.b, zs = zs.b) // WHILE_CONSES
	{
		arr.push(A4(f, ws.a, xs.a, ys.a, zs.a));
	}
	return _List_fromArray(arr);
});

var _List_map5 = F6(function(f, vs, ws, xs, ys, zs)
{
	for (var arr = []; vs.b && ws.b && xs.b && ys.b && zs.b; vs = vs.b, ws = ws.b, xs = xs.b, ys = ys.b, zs = zs.b) // WHILE_CONSES
	{
		arr.push(A5(f, vs.a, ws.a, xs.a, ys.a, zs.a));
	}
	return _List_fromArray(arr);
});

var _List_sortBy = F2(function(f, xs)
{
	return _List_fromArray(_List_toArray(xs).sort(function(a, b) {
		return _Utils_cmp(f(a), f(b));
	}));
});

var _List_sortWith = F2(function(f, xs)
{
	return _List_fromArray(_List_toArray(xs).sort(function(a, b) {
		var ord = A2(f, a, b);
		return ord === $elm$core$Basics$EQ ? 0 : ord === $elm$core$Basics$LT ? -1 : 1;
	}));
});



// MATH

var _Basics_add = F2(function(a, b) { return a + b; });
var _Basics_sub = F2(function(a, b) { return a - b; });
var _Basics_mul = F2(function(a, b) { return a * b; });
var _Basics_fdiv = F2(function(a, b) { return a / b; });
var _Basics_idiv = F2(function(a, b) { return (a / b) | 0; });
var _Basics_pow = F2(Math.pow);

var _Basics_remainderBy = F2(function(b, a) { return a % b; });

// https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/divmodnote-letter.pdf
var _Basics_modBy = F2(function(modulus, x)
{
	var answer = x % modulus;
	return modulus === 0
		? _Debug_crash(11)
		:
	((answer > 0 && modulus < 0) || (answer < 0 && modulus > 0))
		? answer + modulus
		: answer;
});


// TRIGONOMETRY

var _Basics_pi = Math.PI;
var _Basics_e = Math.E;
var _Basics_cos = Math.cos;
var _Basics_sin = Math.sin;
var _Basics_tan = Math.tan;
var _Basics_acos = Math.acos;
var _Basics_asin = Math.asin;
var _Basics_atan = Math.atan;
var _Basics_atan2 = F2(Math.atan2);


// MORE MATH

function _Basics_toFloat(x) { return x; }
function _Basics_truncate(n) { return n | 0; }
function _Basics_isInfinite(n) { return n === Infinity || n === -Infinity; }

var _Basics_ceiling = Math.ceil;
var _Basics_floor = Math.floor;
var _Basics_round = Math.round;
var _Basics_sqrt = Math.sqrt;
var _Basics_log = Math.log;
var _Basics_isNaN = isNaN;


// BOOLEANS

function _Basics_not(bool) { return !bool; }
var _Basics_and = F2(function(a, b) { return a && b; });
var _Basics_or  = F2(function(a, b) { return a || b; });
var _Basics_xor = F2(function(a, b) { return a !== b; });



var _String_cons = F2(function(chr, str)
{
	return chr + str;
});

function _String_uncons(string)
{
	var word = string.charCodeAt(0);
	return !isNaN(word)
		? $elm$core$Maybe$Just(
			0xD800 <= word && word <= 0xDBFF
				? _Utils_Tuple2(_Utils_chr(string[0] + string[1]), string.slice(2))
				: _Utils_Tuple2(_Utils_chr(string[0]), string.slice(1))
		)
		: $elm$core$Maybe$Nothing;
}

var _String_append = F2(function(a, b)
{
	return a + b;
});

function _String_length(str)
{
	return str.length;
}

var _String_map = F2(function(func, string)
{
	var len = string.length;
	var array = new Array(len);
	var i = 0;
	while (i < len)
	{
		var word = string.charCodeAt(i);
		if (0xD800 <= word && word <= 0xDBFF)
		{
			array[i] = func(_Utils_chr(string[i] + string[i+1]));
			i += 2;
			continue;
		}
		array[i] = func(_Utils_chr(string[i]));
		i++;
	}
	return array.join('');
});

var _String_filter = F2(function(isGood, str)
{
	var arr = [];
	var len = str.length;
	var i = 0;
	while (i < len)
	{
		var char = str[i];
		var word = str.charCodeAt(i);
		i++;
		if (0xD800 <= word && word <= 0xDBFF)
		{
			char += str[i];
			i++;
		}

		if (isGood(_Utils_chr(char)))
		{
			arr.push(char);
		}
	}
	return arr.join('');
});

function _String_reverse(str)
{
	var len = str.length;
	var arr = new Array(len);
	var i = 0;
	while (i < len)
	{
		var word = str.charCodeAt(i);
		if (0xD800 <= word && word <= 0xDBFF)
		{
			arr[len - i] = str[i + 1];
			i++;
			arr[len - i] = str[i - 1];
			i++;
		}
		else
		{
			arr[len - i] = str[i];
			i++;
		}
	}
	return arr.join('');
}

var _String_foldl = F3(function(func, state, string)
{
	var len = string.length;
	var i = 0;
	while (i < len)
	{
		var char = string[i];
		var word = string.charCodeAt(i);
		i++;
		if (0xD800 <= word && word <= 0xDBFF)
		{
			char += string[i];
			i++;
		}
		state = A2(func, _Utils_chr(char), state);
	}
	return state;
});

var _String_foldr = F3(function(func, state, string)
{
	var i = string.length;
	while (i--)
	{
		var char = string[i];
		var word = string.charCodeAt(i);
		if (0xDC00 <= word && word <= 0xDFFF)
		{
			i--;
			char = string[i] + char;
		}
		state = A2(func, _Utils_chr(char), state);
	}
	return state;
});

var _String_split = F2(function(sep, str)
{
	return str.split(sep);
});

var _String_join = F2(function(sep, strs)
{
	return strs.join(sep);
});

var _String_slice = F3(function(start, end, str) {
	return str.slice(start, end);
});

function _String_trim(str)
{
	return str.trim();
}

function _String_trimLeft(str)
{
	return str.replace(/^\s+/, '');
}

function _String_trimRight(str)
{
	return str.replace(/\s+$/, '');
}

function _String_words(str)
{
	return _List_fromArray(str.trim().split(/\s+/g));
}

function _String_lines(str)
{
	return _List_fromArray(str.split(/\r\n|\r|\n/g));
}

function _String_toUpper(str)
{
	return str.toUpperCase();
}

function _String_toLower(str)
{
	return str.toLowerCase();
}

var _String_any = F2(function(isGood, string)
{
	var i = string.length;
	while (i--)
	{
		var char = string[i];
		var word = string.charCodeAt(i);
		if (0xDC00 <= word && word <= 0xDFFF)
		{
			i--;
			char = string[i] + char;
		}
		if (isGood(_Utils_chr(char)))
		{
			return true;
		}
	}
	return false;
});

var _String_all = F2(function(isGood, string)
{
	var i = string.length;
	while (i--)
	{
		var char = string[i];
		var word = string.charCodeAt(i);
		if (0xDC00 <= word && word <= 0xDFFF)
		{
			i--;
			char = string[i] + char;
		}
		if (!isGood(_Utils_chr(char)))
		{
			return false;
		}
	}
	return true;
});

var _String_contains = F2(function(sub, str)
{
	return str.indexOf(sub) > -1;
});

var _String_startsWith = F2(function(sub, str)
{
	return str.indexOf(sub) === 0;
});

var _String_endsWith = F2(function(sub, str)
{
	return str.length >= sub.length &&
		str.lastIndexOf(sub) === str.length - sub.length;
});

var _String_indexes = F2(function(sub, str)
{
	var subLen = sub.length;

	if (subLen < 1)
	{
		return _List_Nil;
	}

	var i = 0;
	var is = [];

	while ((i = str.indexOf(sub, i)) > -1)
	{
		is.push(i);
		i = i + subLen;
	}

	return _List_fromArray(is);
});


// TO STRING

function _String_fromNumber(number)
{
	return number + '';
}


// INT CONVERSIONS

function _String_toInt(str)
{
	var total = 0;
	var code0 = str.charCodeAt(0);
	var start = code0 == 0x2B /* + */ || code0 == 0x2D /* - */ ? 1 : 0;

	for (var i = start; i < str.length; ++i)
	{
		var code = str.charCodeAt(i);
		if (code < 0x30 || 0x39 < code)
		{
			return $elm$core$Maybe$Nothing;
		}
		total = 10 * total + code - 0x30;
	}

	return i == start
		? $elm$core$Maybe$Nothing
		: $elm$core$Maybe$Just(code0 == 0x2D ? -total : total);
}


// FLOAT CONVERSIONS

function _String_toFloat(s)
{
	// check if it is a hex, octal, or binary number
	if (s.length === 0 || /[\sxbo]/.test(s))
	{
		return $elm$core$Maybe$Nothing;
	}
	var n = +s;
	// faster isNaN check
	return n === n ? $elm$core$Maybe$Just(n) : $elm$core$Maybe$Nothing;
}

function _String_fromList(chars)
{
	return _List_toArray(chars).join('');
}




function _Char_toCode(char)
{
	var code = char.charCodeAt(0);
	if (0xD800 <= code && code <= 0xDBFF)
	{
		return (code - 0xD800) * 0x400 + char.charCodeAt(1) - 0xDC00 + 0x10000
	}
	return code;
}

function _Char_fromCode(code)
{
	return _Utils_chr(
		(code < 0 || 0x10FFFF < code)
			? '\uFFFD'
			:
		(code <= 0xFFFF)
			? String.fromCharCode(code)
			:
		(code -= 0x10000,
			String.fromCharCode(Math.floor(code / 0x400) + 0xD800, code % 0x400 + 0xDC00)
		)
	);
}

function _Char_toUpper(char)
{
	return _Utils_chr(char.toUpperCase());
}

function _Char_toLower(char)
{
	return _Utils_chr(char.toLowerCase());
}

function _Char_toLocaleUpper(char)
{
	return _Utils_chr(char.toLocaleUpperCase());
}

function _Char_toLocaleLower(char)
{
	return _Utils_chr(char.toLocaleLowerCase());
}



/**_UNUSED/
function _Json_errorToString(error)
{
	return $elm$json$Json$Decode$errorToString(error);
}
//*/


// CORE DECODERS

function _Json_succeed(msg)
{
	return {
		$: 0,
		a: msg
	};
}

function _Json_fail(msg)
{
	return {
		$: 1,
		a: msg
	};
}

function _Json_decodePrim(decoder)
{
	return { $: 2, b: decoder };
}

var _Json_decodeInt = _Json_decodePrim(function(value) {
	return (typeof value !== 'number')
		? _Json_expecting('an INT', value)
		:
	(-2147483647 < value && value < 2147483647 && (value | 0) === value)
		? $elm$core$Result$Ok(value)
		:
	(isFinite(value) && !(value % 1))
		? $elm$core$Result$Ok(value)
		: _Json_expecting('an INT', value);
});

var _Json_decodeBool = _Json_decodePrim(function(value) {
	return (typeof value === 'boolean')
		? $elm$core$Result$Ok(value)
		: _Json_expecting('a BOOL', value);
});

var _Json_decodeFloat = _Json_decodePrim(function(value) {
	return (typeof value === 'number')
		? $elm$core$Result$Ok(value)
		: _Json_expecting('a FLOAT', value);
});

var _Json_decodeValue = _Json_decodePrim(function(value) {
	return $elm$core$Result$Ok(_Json_wrap(value));
});

var _Json_decodeString = _Json_decodePrim(function(value) {
	return (typeof value === 'string')
		? $elm$core$Result$Ok(value)
		: (value instanceof String)
			? $elm$core$Result$Ok(value + '')
			: _Json_expecting('a STRING', value);
});

function _Json_decodeList(decoder) { return { $: 3, b: decoder }; }
function _Json_decodeArray(decoder) { return { $: 4, b: decoder }; }

function _Json_decodeNull(value) { return { $: 5, c: value }; }

var _Json_decodeField = F2(function(field, decoder)
{
	return {
		$: 6,
		d: field,
		b: decoder
	};
});

var _Json_decodeIndex = F2(function(index, decoder)
{
	return {
		$: 7,
		e: index,
		b: decoder
	};
});

function _Json_decodeKeyValuePairs(decoder)
{
	return {
		$: 8,
		b: decoder
	};
}

function _Json_mapMany(f, decoders)
{
	return {
		$: 9,
		f: f,
		g: decoders
	};
}

var _Json_andThen = F2(function(callback, decoder)
{
	return {
		$: 10,
		b: decoder,
		h: callback
	};
});

function _Json_oneOf(decoders)
{
	return {
		$: 11,
		g: decoders
	};
}


// DECODING OBJECTS

var _Json_map1 = F2(function(f, d1)
{
	return _Json_mapMany(f, [d1]);
});

var _Json_map2 = F3(function(f, d1, d2)
{
	return _Json_mapMany(f, [d1, d2]);
});

var _Json_map3 = F4(function(f, d1, d2, d3)
{
	return _Json_mapMany(f, [d1, d2, d3]);
});

var _Json_map4 = F5(function(f, d1, d2, d3, d4)
{
	return _Json_mapMany(f, [d1, d2, d3, d4]);
});

var _Json_map5 = F6(function(f, d1, d2, d3, d4, d5)
{
	return _Json_mapMany(f, [d1, d2, d3, d4, d5]);
});

var _Json_map6 = F7(function(f, d1, d2, d3, d4, d5, d6)
{
	return _Json_mapMany(f, [d1, d2, d3, d4, d5, d6]);
});

var _Json_map7 = F8(function(f, d1, d2, d3, d4, d5, d6, d7)
{
	return _Json_mapMany(f, [d1, d2, d3, d4, d5, d6, d7]);
});

var _Json_map8 = F9(function(f, d1, d2, d3, d4, d5, d6, d7, d8)
{
	return _Json_mapMany(f, [d1, d2, d3, d4, d5, d6, d7, d8]);
});


// DECODE

var _Json_runOnString = F2(function(decoder, string)
{
	try
	{
		var value = JSON.parse(string);
		return _Json_runHelp(decoder, value);
	}
	catch (e)
	{
		return $elm$core$Result$Err(A2($elm$json$Json$Decode$Failure, 'This is not valid JSON! ' + e.message, _Json_wrap(string)));
	}
});

var _Json_run = F2(function(decoder, value)
{
	return _Json_runHelp(decoder, _Json_unwrap(value));
});

function _Json_runHelp(decoder, value)
{
	switch (decoder.$)
	{
		case 2:
			return decoder.b(value);

		case 5:
			return (value === null)
				? $elm$core$Result$Ok(decoder.c)
				: _Json_expecting('null', value);

		case 3:
			if (!_Json_isArray(value))
			{
				return _Json_expecting('a LIST', value);
			}
			return _Json_runArrayDecoder(decoder.b, value, _List_fromArray);

		case 4:
			if (!_Json_isArray(value))
			{
				return _Json_expecting('an ARRAY', value);
			}
			return _Json_runArrayDecoder(decoder.b, value, _Json_toElmArray);

		case 6:
			var field = decoder.d;
			if (typeof value !== 'object' || value === null || !(field in value))
			{
				return _Json_expecting('an OBJECT with a field named `' + field + '`', value);
			}
			var result = _Json_runHelp(decoder.b, value[field]);
			return ($elm$core$Result$isOk(result)) ? result : $elm$core$Result$Err(A2($elm$json$Json$Decode$Field, field, result.a));

		case 7:
			var index = decoder.e;
			if (!_Json_isArray(value))
			{
				return _Json_expecting('an ARRAY', value);
			}
			if (index >= value.length)
			{
				return _Json_expecting('a LONGER array. Need index ' + index + ' but only see ' + value.length + ' entries', value);
			}
			var result = _Json_runHelp(decoder.b, value[index]);
			return ($elm$core$Result$isOk(result)) ? result : $elm$core$Result$Err(A2($elm$json$Json$Decode$Index, index, result.a));

		case 8:
			if (typeof value !== 'object' || value === null || _Json_isArray(value))
			{
				return _Json_expecting('an OBJECT', value);
			}

			var keyValuePairs = _List_Nil;
			// TODO test perf of Object.keys and switch when support is good enough
			for (var key in value)
			{
				if (value.hasOwnProperty(key))
				{
					var result = _Json_runHelp(decoder.b, value[key]);
					if (!$elm$core$Result$isOk(result))
					{
						return $elm$core$Result$Err(A2($elm$json$Json$Decode$Field, key, result.a));
					}
					keyValuePairs = _List_Cons(_Utils_Tuple2(key, result.a), keyValuePairs);
				}
			}
			return $elm$core$Result$Ok($elm$core$List$reverse(keyValuePairs));

		case 9:
			var answer = decoder.f;
			var decoders = decoder.g;
			for (var i = 0; i < decoders.length; i++)
			{
				var result = _Json_runHelp(decoders[i], value);
				if (!$elm$core$Result$isOk(result))
				{
					return result;
				}
				answer = answer(result.a);
			}
			return $elm$core$Result$Ok(answer);

		case 10:
			var result = _Json_runHelp(decoder.b, value);
			return (!$elm$core$Result$isOk(result))
				? result
				: _Json_runHelp(decoder.h(result.a), value);

		case 11:
			var errors = _List_Nil;
			for (var temp = decoder.g; temp.b; temp = temp.b) // WHILE_CONS
			{
				var result = _Json_runHelp(temp.a, value);
				if ($elm$core$Result$isOk(result))
				{
					return result;
				}
				errors = _List_Cons(result.a, errors);
			}
			return $elm$core$Result$Err($elm$json$Json$Decode$OneOf($elm$core$List$reverse(errors)));

		case 1:
			return $elm$core$Result$Err(A2($elm$json$Json$Decode$Failure, decoder.a, _Json_wrap(value)));

		case 0:
			return $elm$core$Result$Ok(decoder.a);
	}
}

function _Json_runArrayDecoder(decoder, value, toElmValue)
{
	var len = value.length;
	var array = new Array(len);
	for (var i = 0; i < len; i++)
	{
		var result = _Json_runHelp(decoder, value[i]);
		if (!$elm$core$Result$isOk(result))
		{
			return $elm$core$Result$Err(A2($elm$json$Json$Decode$Index, i, result.a));
		}
		array[i] = result.a;
	}
	return $elm$core$Result$Ok(toElmValue(array));
}

function _Json_isArray(value)
{
	return Array.isArray(value) || (typeof FileList !== 'undefined' && value instanceof FileList);
}

function _Json_toElmArray(array)
{
	return A2($elm$core$Array$initialize, array.length, function(i) { return array[i]; });
}

function _Json_expecting(type, value)
{
	return $elm$core$Result$Err(A2($elm$json$Json$Decode$Failure, 'Expecting ' + type, _Json_wrap(value)));
}


// EQUALITY

function _Json_equality(x, y)
{
	if (x === y)
	{
		return true;
	}

	if (x.$ !== y.$)
	{
		return false;
	}

	switch (x.$)
	{
		case 0:
		case 1:
			return x.a === y.a;

		case 2:
			return x.b === y.b;

		case 5:
			return x.c === y.c;

		case 3:
		case 4:
		case 8:
			return _Json_equality(x.b, y.b);

		case 6:
			return x.d === y.d && _Json_equality(x.b, y.b);

		case 7:
			return x.e === y.e && _Json_equality(x.b, y.b);

		case 9:
			return x.f === y.f && _Json_listEquality(x.g, y.g);

		case 10:
			return x.h === y.h && _Json_equality(x.b, y.b);

		case 11:
			return _Json_listEquality(x.g, y.g);
	}
}

function _Json_listEquality(aDecoders, bDecoders)
{
	var len = aDecoders.length;
	if (len !== bDecoders.length)
	{
		return false;
	}
	for (var i = 0; i < len; i++)
	{
		if (!_Json_equality(aDecoders[i], bDecoders[i]))
		{
			return false;
		}
	}
	return true;
}


// ENCODE

var _Json_encode = F2(function(indentLevel, value)
{
	return JSON.stringify(_Json_unwrap(value), null, indentLevel) + '';
});

function _Json_wrap_UNUSED(value) { return { $: 0, a: value }; }
function _Json_unwrap_UNUSED(value) { return value.a; }

function _Json_wrap(value) { return value; }
function _Json_unwrap(value) { return value; }

function _Json_emptyArray() { return []; }
function _Json_emptyObject() { return {}; }

var _Json_addField = F3(function(key, value, object)
{
	object[key] = _Json_unwrap(value);
	return object;
});

function _Json_addEntry(func)
{
	return F2(function(entry, array)
	{
		array.push(_Json_unwrap(func(entry)));
		return array;
	});
}

var _Json_encodeNull = _Json_wrap(null);



// TASKS

function _Scheduler_succeed(value)
{
	return {
		$: 0,
		a: value
	};
}

function _Scheduler_fail(error)
{
	return {
		$: 1,
		a: error
	};
}

function _Scheduler_binding(callback)
{
	return {
		$: 2,
		b: callback,
		c: null
	};
}

var _Scheduler_andThen = F2(function(callback, task)
{
	return {
		$: 3,
		b: callback,
		d: task
	};
});

var _Scheduler_onError = F2(function(callback, task)
{
	return {
		$: 4,
		b: callback,
		d: task
	};
});

function _Scheduler_receive(callback)
{
	return {
		$: 5,
		b: callback
	};
}


// PROCESSES

var _Scheduler_guid = 0;

function _Scheduler_rawSpawn(task)
{
	var proc = {
		$: 0,
		e: _Scheduler_guid++,
		f: task,
		g: null,
		h: []
	};

	_Scheduler_enqueue(proc);

	return proc;
}

function _Scheduler_spawn(task)
{
	return _Scheduler_binding(function(callback) {
		callback(_Scheduler_succeed(_Scheduler_rawSpawn(task)));
	});
}

function _Scheduler_rawSend(proc, msg)
{
	proc.h.push(msg);
	_Scheduler_enqueue(proc);
}

var _Scheduler_send = F2(function(proc, msg)
{
	return _Scheduler_binding(function(callback) {
		_Scheduler_rawSend(proc, msg);
		callback(_Scheduler_succeed(_Utils_Tuple0));
	});
});

function _Scheduler_kill(proc)
{
	return _Scheduler_binding(function(callback) {
		var task = proc.f;
		if (task.$ === 2 && task.c)
		{
			task.c();
		}

		proc.f = null;

		callback(_Scheduler_succeed(_Utils_Tuple0));
	});
}


/* STEP PROCESSES

type alias Process =
  { $ : tag
  , id : unique_id
  , root : Task
  , stack : null | { $: SUCCEED | FAIL, a: callback, b: stack }
  , mailbox : [msg]
  }

*/


var _Scheduler_working = false;
var _Scheduler_queue = [];


function _Scheduler_enqueue(proc)
{
	_Scheduler_queue.push(proc);
	if (_Scheduler_working)
	{
		return;
	}
	_Scheduler_working = true;
	while (proc = _Scheduler_queue.shift())
	{
		_Scheduler_step(proc);
	}
	_Scheduler_working = false;
}


function _Scheduler_step(proc)
{
	while (proc.f)
	{
		var rootTag = proc.f.$;
		if (rootTag === 0 || rootTag === 1)
		{
			while (proc.g && proc.g.$ !== rootTag)
			{
				proc.g = proc.g.i;
			}
			if (!proc.g)
			{
				return;
			}
			proc.f = proc.g.b(proc.f.a);
			proc.g = proc.g.i;
		}
		else if (rootTag === 2)
		{
			proc.f.c = proc.f.b(function(newRoot) {
				proc.f = newRoot;
				_Scheduler_enqueue(proc);
			});
			return;
		}
		else if (rootTag === 5)
		{
			if (proc.h.length === 0)
			{
				return;
			}
			proc.f = proc.f.b(proc.h.shift());
		}
		else // if (rootTag === 3 || rootTag === 4)
		{
			proc.g = {
				$: rootTag === 3 ? 0 : 1,
				b: proc.f.b,
				i: proc.g
			};
			proc.f = proc.f.d;
		}
	}
}



function _Process_sleep(time)
{
	return _Scheduler_binding(function(callback) {
		var id = setTimeout(function() {
			callback(_Scheduler_succeed(_Utils_Tuple0));
		}, time);

		return function() { clearTimeout(id); };
	});
}




// PROGRAMS


var _Platform_worker = F4(function(impl, flagDecoder, debugMetadata, args)
{
	return _Platform_initialize(
		flagDecoder,
		args,
		impl.dM,
		impl.eK,
		impl.ey,
		function() { return function() {} }
	);
});



// INITIALIZE A PROGRAM


function _Platform_initialize(flagDecoder, args, init, update, subscriptions, stepperBuilder)
{
	var result = A2(_Json_run, flagDecoder, _Json_wrap(args ? args['flags'] : undefined));
	$elm$core$Result$isOk(result) || _Debug_crash(2 /**_UNUSED/, _Json_errorToString(result.a) /**/);
	var managers = {};
	var initPair = init(result.a);
	var model = initPair.a;
	var stepper = stepperBuilder(sendToApp, model);
	var ports = _Platform_setupEffects(managers, sendToApp);

	function sendToApp(msg, viewMetadata)
	{
		var pair = A2(update, msg, model);
		stepper(model = pair.a, viewMetadata);
		_Platform_enqueueEffects(managers, pair.b, subscriptions(model));
	}

	_Platform_enqueueEffects(managers, initPair.b, subscriptions(model));

	return ports ? { ports: ports } : {};
}



// TRACK PRELOADS
//
// This is used by code in elm/browser and elm/http
// to register any HTTP requests that are triggered by init.
//


var _Platform_preload;


function _Platform_registerPreload(url)
{
	_Platform_preload.add(url);
}



// EFFECT MANAGERS


var _Platform_effectManagers = {};


function _Platform_setupEffects(managers, sendToApp)
{
	var ports;

	// setup all necessary effect managers
	for (var key in _Platform_effectManagers)
	{
		var manager = _Platform_effectManagers[key];

		if (manager.a)
		{
			ports = ports || {};
			ports[key] = manager.a(key, sendToApp);
		}

		managers[key] = _Platform_instantiateManager(manager, sendToApp);
	}

	return ports;
}


function _Platform_createManager(init, onEffects, onSelfMsg, cmdMap, subMap)
{
	return {
		b: init,
		c: onEffects,
		d: onSelfMsg,
		e: cmdMap,
		f: subMap
	};
}


function _Platform_instantiateManager(info, sendToApp)
{
	var router = {
		g: sendToApp,
		h: undefined
	};

	var onEffects = info.c;
	var onSelfMsg = info.d;
	var cmdMap = info.e;
	var subMap = info.f;

	function loop(state)
	{
		return A2(_Scheduler_andThen, loop, _Scheduler_receive(function(msg)
		{
			var value = msg.a;

			if (msg.$ === 0)
			{
				return A3(onSelfMsg, router, value, state);
			}

			return cmdMap && subMap
				? A4(onEffects, router, value.i, value.j, state)
				: A3(onEffects, router, cmdMap ? value.i : value.j, state);
		}));
	}

	return router.h = _Scheduler_rawSpawn(A2(_Scheduler_andThen, loop, info.b));
}



// ROUTING


var _Platform_sendToApp = F2(function(router, msg)
{
	return _Scheduler_binding(function(callback)
	{
		router.g(msg);
		callback(_Scheduler_succeed(_Utils_Tuple0));
	});
});


var _Platform_sendToSelf = F2(function(router, msg)
{
	return A2(_Scheduler_send, router.h, {
		$: 0,
		a: msg
	});
});



// BAGS


function _Platform_leaf(home)
{
	return function(value)
	{
		return {
			$: 1,
			k: home,
			l: value
		};
	};
}


function _Platform_batch(list)
{
	return {
		$: 2,
		m: list
	};
}


var _Platform_map = F2(function(tagger, bag)
{
	return {
		$: 3,
		n: tagger,
		o: bag
	}
});



// PIPE BAGS INTO EFFECT MANAGERS
//
// Effects must be queued!
//
// Say your init contains a synchronous command, like Time.now or Time.here
//
//   - This will produce a batch of effects (FX_1)
//   - The synchronous task triggers the subsequent `update` call
//   - This will produce a batch of effects (FX_2)
//
// If we just start dispatching FX_2, subscriptions from FX_2 can be processed
// before subscriptions from FX_1. No good! Earlier versions of this code had
// this problem, leading to these reports:
//
//   https://github.com/elm/core/issues/980
//   https://github.com/elm/core/pull/981
//   https://github.com/elm/compiler/issues/1776
//
// The queue is necessary to avoid ordering issues for synchronous commands.


// Why use true/false here? Why not just check the length of the queue?
// The goal is to detect "are we currently dispatching effects?" If we
// are, we need to bail and let the ongoing while loop handle things.
//
// Now say the queue has 1 element. When we dequeue the final element,
// the queue will be empty, but we are still actively dispatching effects.
// So you could get queue jumping in a really tricky category of cases.
//
var _Platform_effectsQueue = [];
var _Platform_effectsActive = false;


function _Platform_enqueueEffects(managers, cmdBag, subBag)
{
	_Platform_effectsQueue.push({ p: managers, q: cmdBag, r: subBag });

	if (_Platform_effectsActive) return;

	_Platform_effectsActive = true;
	for (var fx; fx = _Platform_effectsQueue.shift(); )
	{
		_Platform_dispatchEffects(fx.p, fx.q, fx.r);
	}
	_Platform_effectsActive = false;
}


function _Platform_dispatchEffects(managers, cmdBag, subBag)
{
	var effectsDict = {};
	_Platform_gatherEffects(true, cmdBag, effectsDict, null);
	_Platform_gatherEffects(false, subBag, effectsDict, null);

	for (var home in managers)
	{
		_Scheduler_rawSend(managers[home], {
			$: 'fx',
			a: effectsDict[home] || { i: _List_Nil, j: _List_Nil }
		});
	}
}


function _Platform_gatherEffects(isCmd, bag, effectsDict, taggers)
{
	switch (bag.$)
	{
		case 1:
			var home = bag.k;
			var effect = _Platform_toEffect(isCmd, home, taggers, bag.l);
			effectsDict[home] = _Platform_insert(isCmd, effect, effectsDict[home]);
			return;

		case 2:
			for (var list = bag.m; list.b; list = list.b) // WHILE_CONS
			{
				_Platform_gatherEffects(isCmd, list.a, effectsDict, taggers);
			}
			return;

		case 3:
			_Platform_gatherEffects(isCmd, bag.o, effectsDict, {
				s: bag.n,
				t: taggers
			});
			return;
	}
}


function _Platform_toEffect(isCmd, home, taggers, value)
{
	function applyTaggers(x)
	{
		for (var temp = taggers; temp; temp = temp.t)
		{
			x = temp.s(x);
		}
		return x;
	}

	var map = isCmd
		? _Platform_effectManagers[home].e
		: _Platform_effectManagers[home].f;

	return A2(map, applyTaggers, value)
}


function _Platform_insert(isCmd, newEffect, effects)
{
	effects = effects || { i: _List_Nil, j: _List_Nil };

	isCmd
		? (effects.i = _List_Cons(newEffect, effects.i))
		: (effects.j = _List_Cons(newEffect, effects.j));

	return effects;
}



// PORTS


function _Platform_checkPortName(name)
{
	if (_Platform_effectManagers[name])
	{
		_Debug_crash(3, name)
	}
}



// OUTGOING PORTS


function _Platform_outgoingPort(name, converter)
{
	_Platform_checkPortName(name);
	_Platform_effectManagers[name] = {
		e: _Platform_outgoingPortMap,
		u: converter,
		a: _Platform_setupOutgoingPort
	};
	return _Platform_leaf(name);
}


var _Platform_outgoingPortMap = F2(function(tagger, value) { return value; });


function _Platform_setupOutgoingPort(name)
{
	var subs = [];
	var converter = _Platform_effectManagers[name].u;

	// CREATE MANAGER

	var init = _Process_sleep(0);

	_Platform_effectManagers[name].b = init;
	_Platform_effectManagers[name].c = F3(function(router, cmdList, state)
	{
		for ( ; cmdList.b; cmdList = cmdList.b) // WHILE_CONS
		{
			// grab a separate reference to subs in case unsubscribe is called
			var currentSubs = subs;
			var value = _Json_unwrap(converter(cmdList.a));
			for (var i = 0; i < currentSubs.length; i++)
			{
				currentSubs[i](value);
			}
		}
		return init;
	});

	// PUBLIC API

	function subscribe(callback)
	{
		subs.push(callback);
	}

	function unsubscribe(callback)
	{
		// copy subs into a new array in case unsubscribe is called within a
		// subscribed callback
		subs = subs.slice();
		var index = subs.indexOf(callback);
		if (index >= 0)
		{
			subs.splice(index, 1);
		}
	}

	return {
		subscribe: subscribe,
		unsubscribe: unsubscribe
	};
}



// INCOMING PORTS


function _Platform_incomingPort(name, converter)
{
	_Platform_checkPortName(name);
	_Platform_effectManagers[name] = {
		f: _Platform_incomingPortMap,
		u: converter,
		a: _Platform_setupIncomingPort
	};
	return _Platform_leaf(name);
}


var _Platform_incomingPortMap = F2(function(tagger, finalTagger)
{
	return function(value)
	{
		return tagger(finalTagger(value));
	};
});


function _Platform_setupIncomingPort(name, sendToApp)
{
	var subs = _List_Nil;
	var converter = _Platform_effectManagers[name].u;

	// CREATE MANAGER

	var init = _Scheduler_succeed(null);

	_Platform_effectManagers[name].b = init;
	_Platform_effectManagers[name].c = F3(function(router, subList, state)
	{
		subs = subList;
		return init;
	});

	// PUBLIC API

	function send(incomingValue)
	{
		var result = A2(_Json_run, converter, _Json_wrap(incomingValue));

		$elm$core$Result$isOk(result) || _Debug_crash(4, name, result.a);

		var value = result.a;
		for (var temp = subs; temp.b; temp = temp.b) // WHILE_CONS
		{
			sendToApp(temp.a(value));
		}
	}

	return { send: send };
}



// EXPORT ELM MODULES
//
// Have DEBUG and PROD versions so that we can (1) give nicer errors in
// debug mode and (2) not pay for the bits needed for that in prod mode.
//


function _Platform_export(exports)
{
	scope['Elm']
		? _Platform_mergeExportsProd(scope['Elm'], exports)
		: scope['Elm'] = exports;
}


function _Platform_mergeExportsProd(obj, exports)
{
	for (var name in exports)
	{
		(name in obj)
			? (name == 'init')
				? _Debug_crash(6)
				: _Platform_mergeExportsProd(obj[name], exports[name])
			: (obj[name] = exports[name]);
	}
}


function _Platform_export_UNUSED(exports)
{
	scope['Elm']
		? _Platform_mergeExportsDebug('Elm', scope['Elm'], exports)
		: scope['Elm'] = exports;
}


function _Platform_mergeExportsDebug(moduleName, obj, exports)
{
	for (var name in exports)
	{
		(name in obj)
			? (name == 'init')
				? _Debug_crash(6, moduleName)
				: _Platform_mergeExportsDebug(moduleName + '.' + name, obj[name], exports[name])
			: (obj[name] = exports[name]);
	}
}




// HELPERS


var _VirtualDom_divertHrefToApp;

var _VirtualDom_doc = typeof document !== 'undefined' ? document : {};


function _VirtualDom_appendChild(parent, child)
{
	parent.appendChild(child);
}

var _VirtualDom_init = F4(function(virtualNode, flagDecoder, debugMetadata, args)
{
	// NOTE: this function needs _Platform_export available to work

	/**/
	var node = args['node'];
	//*/
	/**_UNUSED/
	var node = args && args['node'] ? args['node'] : _Debug_crash(0);
	//*/

	node.parentNode.replaceChild(
		_VirtualDom_render(virtualNode, function() {}),
		node
	);

	return {};
});



// TEXT


function _VirtualDom_text(string)
{
	return {
		$: 0,
		a: string
	};
}



// NODE


var _VirtualDom_nodeNS = F2(function(namespace, tag)
{
	return F2(function(factList, kidList)
	{
		for (var kids = [], descendantsCount = 0; kidList.b; kidList = kidList.b) // WHILE_CONS
		{
			var kid = kidList.a;
			descendantsCount += (kid.b || 0);
			kids.push(kid);
		}
		descendantsCount += kids.length;

		return {
			$: 1,
			c: tag,
			d: _VirtualDom_organizeFacts(factList),
			e: kids,
			f: namespace,
			b: descendantsCount
		};
	});
});


var _VirtualDom_node = _VirtualDom_nodeNS(undefined);



// KEYED NODE


var _VirtualDom_keyedNodeNS = F2(function(namespace, tag)
{
	return F2(function(factList, kidList)
	{
		for (var kids = [], descendantsCount = 0; kidList.b; kidList = kidList.b) // WHILE_CONS
		{
			var kid = kidList.a;
			descendantsCount += (kid.b.b || 0);
			kids.push(kid);
		}
		descendantsCount += kids.length;

		return {
			$: 2,
			c: tag,
			d: _VirtualDom_organizeFacts(factList),
			e: kids,
			f: namespace,
			b: descendantsCount
		};
	});
});


var _VirtualDom_keyedNode = _VirtualDom_keyedNodeNS(undefined);



// CUSTOM


function _VirtualDom_custom(factList, model, render, diff)
{
	return {
		$: 3,
		d: _VirtualDom_organizeFacts(factList),
		g: model,
		h: render,
		i: diff
	};
}



// MAP


var _VirtualDom_map = F2(function(tagger, node)
{
	return {
		$: 4,
		j: tagger,
		k: node,
		b: 1 + (node.b || 0)
	};
});



// LAZY


function _VirtualDom_thunk(refs, thunk)
{
	return {
		$: 5,
		l: refs,
		m: thunk,
		k: undefined
	};
}

var _VirtualDom_lazy = F2(function(func, a)
{
	return _VirtualDom_thunk([func, a], function() {
		return func(a);
	});
});

var _VirtualDom_lazy2 = F3(function(func, a, b)
{
	return _VirtualDom_thunk([func, a, b], function() {
		return A2(func, a, b);
	});
});

var _VirtualDom_lazy3 = F4(function(func, a, b, c)
{
	return _VirtualDom_thunk([func, a, b, c], function() {
		return A3(func, a, b, c);
	});
});

var _VirtualDom_lazy4 = F5(function(func, a, b, c, d)
{
	return _VirtualDom_thunk([func, a, b, c, d], function() {
		return A4(func, a, b, c, d);
	});
});

var _VirtualDom_lazy5 = F6(function(func, a, b, c, d, e)
{
	return _VirtualDom_thunk([func, a, b, c, d, e], function() {
		return A5(func, a, b, c, d, e);
	});
});

var _VirtualDom_lazy6 = F7(function(func, a, b, c, d, e, f)
{
	return _VirtualDom_thunk([func, a, b, c, d, e, f], function() {
		return A6(func, a, b, c, d, e, f);
	});
});

var _VirtualDom_lazy7 = F8(function(func, a, b, c, d, e, f, g)
{
	return _VirtualDom_thunk([func, a, b, c, d, e, f, g], function() {
		return A7(func, a, b, c, d, e, f, g);
	});
});

var _VirtualDom_lazy8 = F9(function(func, a, b, c, d, e, f, g, h)
{
	return _VirtualDom_thunk([func, a, b, c, d, e, f, g, h], function() {
		return A8(func, a, b, c, d, e, f, g, h);
	});
});



// FACTS


var _VirtualDom_on = F2(function(key, handler)
{
	return {
		$: 'a0',
		n: key,
		o: handler
	};
});
var _VirtualDom_style = F2(function(key, value)
{
	return {
		$: 'a1',
		n: key,
		o: value
	};
});
var _VirtualDom_property = F2(function(key, value)
{
	return {
		$: 'a2',
		n: key,
		o: value
	};
});
var _VirtualDom_attribute = F2(function(key, value)
{
	return {
		$: 'a3',
		n: key,
		o: value
	};
});
var _VirtualDom_attributeNS = F3(function(namespace, key, value)
{
	return {
		$: 'a4',
		n: key,
		o: { f: namespace, o: value }
	};
});



// XSS ATTACK VECTOR CHECKS
//
// For some reason, tabs can appear in href protocols and it still works.
// So '\tjava\tSCRIPT:alert("!!!")' and 'javascript:alert("!!!")' are the same
// in practice. That is why _VirtualDom_RE_js and _VirtualDom_RE_js_html look
// so freaky.
//
// Pulling the regular expressions out to the top level gives a slight speed
// boost in small benchmarks (4-10%) but hoisting values to reduce allocation
// can be unpredictable in large programs where JIT may have a harder time with
// functions are not fully self-contained. The benefit is more that the js and
// js_html ones are so weird that I prefer to see them near each other.


var _VirtualDom_RE_script = /^script$/i;
var _VirtualDom_RE_on_formAction = /^(on|formAction$)/i;
var _VirtualDom_RE_js = /^\s*j\s*a\s*v\s*a\s*s\s*c\s*r\s*i\s*p\s*t\s*:/i;
var _VirtualDom_RE_js_html = /^\s*(j\s*a\s*v\s*a\s*s\s*c\s*r\s*i\s*p\s*t\s*:|d\s*a\s*t\s*a\s*:\s*t\s*e\s*x\s*t\s*\/\s*h\s*t\s*m\s*l\s*(,|;))/i;


function _VirtualDom_noScript(tag)
{
	return _VirtualDom_RE_script.test(tag) ? 'p' : tag;
}

function _VirtualDom_noOnOrFormAction(key)
{
	return _VirtualDom_RE_on_formAction.test(key) ? 'data-' + key : key;
}

function _VirtualDom_noInnerHtmlOrFormAction(key)
{
	return key == 'innerHTML' || key == 'formAction' ? 'data-' + key : key;
}

function _VirtualDom_noJavaScriptUri(value)
{
	return _VirtualDom_RE_js.test(value)
		? /**/''//*//**_UNUSED/'javascript:alert("This is an XSS vector. Please use ports or web components instead.")'//*/
		: value;
}

function _VirtualDom_noJavaScriptOrHtmlUri(value)
{
	return _VirtualDom_RE_js_html.test(value)
		? /**/''//*//**_UNUSED/'javascript:alert("This is an XSS vector. Please use ports or web components instead.")'//*/
		: value;
}

function _VirtualDom_noJavaScriptOrHtmlJson(value)
{
	return (typeof _Json_unwrap(value) === 'string' && _VirtualDom_RE_js_html.test(_Json_unwrap(value)))
		? _Json_wrap(
			/**/''//*//**_UNUSED/'javascript:alert("This is an XSS vector. Please use ports or web components instead.")'//*/
		) : value;
}



// MAP FACTS


var _VirtualDom_mapAttribute = F2(function(func, attr)
{
	return (attr.$ === 'a0')
		? A2(_VirtualDom_on, attr.n, _VirtualDom_mapHandler(func, attr.o))
		: attr;
});

function _VirtualDom_mapHandler(func, handler)
{
	var tag = $elm$virtual_dom$VirtualDom$toHandlerInt(handler);

	// 0 = Normal
	// 1 = MayStopPropagation
	// 2 = MayPreventDefault
	// 3 = Custom

	return {
		$: handler.$,
		a:
			!tag
				? A2($elm$json$Json$Decode$map, func, handler.a)
				:
			A3($elm$json$Json$Decode$map2,
				tag < 3
					? _VirtualDom_mapEventTuple
					: _VirtualDom_mapEventRecord,
				$elm$json$Json$Decode$succeed(func),
				handler.a
			)
	};
}

var _VirtualDom_mapEventTuple = F2(function(func, tuple)
{
	return _Utils_Tuple2(func(tuple.a), tuple.b);
});

var _VirtualDom_mapEventRecord = F2(function(func, record)
{
	return {
		V: func(record.V),
		bW: record.bW,
		bS: record.bS
	}
});



// ORGANIZE FACTS


function _VirtualDom_organizeFacts(factList)
{
	for (var facts = {}; factList.b; factList = factList.b) // WHILE_CONS
	{
		var entry = factList.a;

		var tag = entry.$;
		var key = entry.n;
		var value = entry.o;

		if (tag === 'a2')
		{
			(key === 'className')
				? _VirtualDom_addClass(facts, key, _Json_unwrap(value))
				: facts[key] = _Json_unwrap(value);

			continue;
		}

		var subFacts = facts[tag] || (facts[tag] = {});
		(tag === 'a3' && key === 'class')
			? _VirtualDom_addClass(subFacts, key, value)
			: subFacts[key] = value;
	}

	return facts;
}

function _VirtualDom_addClass(object, key, newClass)
{
	var classes = object[key];
	object[key] = classes ? classes + ' ' + newClass : newClass;
}



// RENDER


function _VirtualDom_render(vNode, eventNode)
{
	var tag = vNode.$;

	if (tag === 5)
	{
		return _VirtualDom_render(vNode.k || (vNode.k = vNode.m()), eventNode);
	}

	if (tag === 0)
	{
		return _VirtualDom_doc.createTextNode(vNode.a);
	}

	if (tag === 4)
	{
		var subNode = vNode.k;
		var tagger = vNode.j;

		while (subNode.$ === 4)
		{
			typeof tagger !== 'object'
				? tagger = [tagger, subNode.j]
				: tagger.push(subNode.j);

			subNode = subNode.k;
		}

		var subEventRoot = { j: tagger, p: eventNode };
		var domNode = _VirtualDom_render(subNode, subEventRoot);
		domNode.elm_event_node_ref = subEventRoot;
		return domNode;
	}

	if (tag === 3)
	{
		var domNode = vNode.h(vNode.g);
		_VirtualDom_applyFacts(domNode, eventNode, vNode.d);
		return domNode;
	}

	// at this point `tag` must be 1 or 2

	var domNode = vNode.f
		? _VirtualDom_doc.createElementNS(vNode.f, vNode.c)
		: _VirtualDom_doc.createElement(vNode.c);

	if (_VirtualDom_divertHrefToApp && vNode.c == 'a')
	{
		domNode.addEventListener('click', _VirtualDom_divertHrefToApp(domNode));
	}

	_VirtualDom_applyFacts(domNode, eventNode, vNode.d);

	for (var kids = vNode.e, i = 0; i < kids.length; i++)
	{
		_VirtualDom_appendChild(domNode, _VirtualDom_render(tag === 1 ? kids[i] : kids[i].b, eventNode));
	}

	return domNode;
}



// APPLY FACTS


function _VirtualDom_applyFacts(domNode, eventNode, facts)
{
	for (var key in facts)
	{
		var value = facts[key];

		key === 'a1'
			? _VirtualDom_applyStyles(domNode, value)
			:
		key === 'a0'
			? _VirtualDom_applyEvents(domNode, eventNode, value)
			:
		key === 'a3'
			? _VirtualDom_applyAttrs(domNode, value)
			:
		key === 'a4'
			? _VirtualDom_applyAttrsNS(domNode, value)
			:
		((key !== 'value' && key !== 'checked') || domNode[key] !== value) && (domNode[key] = value);
	}
}



// APPLY STYLES


function _VirtualDom_applyStyles(domNode, styles)
{
	var domNodeStyle = domNode.style;

	for (var key in styles)
	{
		domNodeStyle[key] = styles[key];
	}
}



// APPLY ATTRS


function _VirtualDom_applyAttrs(domNode, attrs)
{
	for (var key in attrs)
	{
		var value = attrs[key];
		typeof value !== 'undefined'
			? domNode.setAttribute(key, value)
			: domNode.removeAttribute(key);
	}
}



// APPLY NAMESPACED ATTRS


function _VirtualDom_applyAttrsNS(domNode, nsAttrs)
{
	for (var key in nsAttrs)
	{
		var pair = nsAttrs[key];
		var namespace = pair.f;
		var value = pair.o;

		typeof value !== 'undefined'
			? domNode.setAttributeNS(namespace, key, value)
			: domNode.removeAttributeNS(namespace, key);
	}
}



// APPLY EVENTS


function _VirtualDom_applyEvents(domNode, eventNode, events)
{
	var allCallbacks = domNode.elmFs || (domNode.elmFs = {});

	for (var key in events)
	{
		var newHandler = events[key];
		var oldCallback = allCallbacks[key];

		if (!newHandler)
		{
			domNode.removeEventListener(key, oldCallback);
			allCallbacks[key] = undefined;
			continue;
		}

		if (oldCallback)
		{
			var oldHandler = oldCallback.q;
			if (oldHandler.$ === newHandler.$)
			{
				oldCallback.q = newHandler;
				continue;
			}
			domNode.removeEventListener(key, oldCallback);
		}

		oldCallback = _VirtualDom_makeCallback(eventNode, newHandler);
		domNode.addEventListener(key, oldCallback,
			_VirtualDom_passiveSupported
			&& { passive: $elm$virtual_dom$VirtualDom$toHandlerInt(newHandler) < 2 }
		);
		allCallbacks[key] = oldCallback;
	}
}



// PASSIVE EVENTS


var _VirtualDom_passiveSupported;

try
{
	window.addEventListener('t', null, Object.defineProperty({}, 'passive', {
		get: function() { _VirtualDom_passiveSupported = true; }
	}));
}
catch(e) {}



// EVENT HANDLERS


function _VirtualDom_makeCallback(eventNode, initialHandler)
{
	function callback(event)
	{
		var handler = callback.q;
		var result = _Json_runHelp(handler.a, event);

		if (!$elm$core$Result$isOk(result))
		{
			return;
		}

		var tag = $elm$virtual_dom$VirtualDom$toHandlerInt(handler);

		// 0 = Normal
		// 1 = MayStopPropagation
		// 2 = MayPreventDefault
		// 3 = Custom

		var value = result.a;
		var message = !tag ? value : tag < 3 ? value.a : value.V;
		var stopPropagation = tag == 1 ? value.b : tag == 3 && value.bW;
		var currentEventNode = (
			stopPropagation && event.stopPropagation(),
			(tag == 2 ? value.b : tag == 3 && value.bS) && event.preventDefault(),
			eventNode
		);
		var tagger;
		var i;
		while (tagger = currentEventNode.j)
		{
			if (typeof tagger == 'function')
			{
				message = tagger(message);
			}
			else
			{
				for (var i = tagger.length; i--; )
				{
					message = tagger[i](message);
				}
			}
			currentEventNode = currentEventNode.p;
		}
		currentEventNode(message, stopPropagation); // stopPropagation implies isSync
	}

	callback.q = initialHandler;

	return callback;
}

function _VirtualDom_equalEvents(x, y)
{
	return x.$ == y.$ && _Json_equality(x.a, y.a);
}



// DIFF


// TODO: Should we do patches like in iOS?
//
// type Patch
//   = At Int Patch
//   | Batch (List Patch)
//   | Change ...
//
// How could it not be better?
//
function _VirtualDom_diff(x, y)
{
	var patches = [];
	_VirtualDom_diffHelp(x, y, patches, 0);
	return patches;
}


function _VirtualDom_pushPatch(patches, type, index, data)
{
	var patch = {
		$: type,
		r: index,
		s: data,
		t: undefined,
		u: undefined
	};
	patches.push(patch);
	return patch;
}


function _VirtualDom_diffHelp(x, y, patches, index)
{
	if (x === y)
	{
		return;
	}

	var xType = x.$;
	var yType = y.$;

	// Bail if you run into different types of nodes. Implies that the
	// structure has changed significantly and it's not worth a diff.
	if (xType !== yType)
	{
		if (xType === 1 && yType === 2)
		{
			y = _VirtualDom_dekey(y);
			yType = 1;
		}
		else
		{
			_VirtualDom_pushPatch(patches, 0, index, y);
			return;
		}
	}

	// Now we know that both nodes are the same $.
	switch (yType)
	{
		case 5:
			var xRefs = x.l;
			var yRefs = y.l;
			var i = xRefs.length;
			var same = i === yRefs.length;
			while (same && i--)
			{
				same = xRefs[i] === yRefs[i];
			}
			if (same)
			{
				y.k = x.k;
				return;
			}
			y.k = y.m();
			var subPatches = [];
			_VirtualDom_diffHelp(x.k, y.k, subPatches, 0);
			subPatches.length > 0 && _VirtualDom_pushPatch(patches, 1, index, subPatches);
			return;

		case 4:
			// gather nested taggers
			var xTaggers = x.j;
			var yTaggers = y.j;
			var nesting = false;

			var xSubNode = x.k;
			while (xSubNode.$ === 4)
			{
				nesting = true;

				typeof xTaggers !== 'object'
					? xTaggers = [xTaggers, xSubNode.j]
					: xTaggers.push(xSubNode.j);

				xSubNode = xSubNode.k;
			}

			var ySubNode = y.k;
			while (ySubNode.$ === 4)
			{
				nesting = true;

				typeof yTaggers !== 'object'
					? yTaggers = [yTaggers, ySubNode.j]
					: yTaggers.push(ySubNode.j);

				ySubNode = ySubNode.k;
			}

			// Just bail if different numbers of taggers. This implies the
			// structure of the virtual DOM has changed.
			if (nesting && xTaggers.length !== yTaggers.length)
			{
				_VirtualDom_pushPatch(patches, 0, index, y);
				return;
			}

			// check if taggers are "the same"
			if (nesting ? !_VirtualDom_pairwiseRefEqual(xTaggers, yTaggers) : xTaggers !== yTaggers)
			{
				_VirtualDom_pushPatch(patches, 2, index, yTaggers);
			}

			// diff everything below the taggers
			_VirtualDom_diffHelp(xSubNode, ySubNode, patches, index + 1);
			return;

		case 0:
			if (x.a !== y.a)
			{
				_VirtualDom_pushPatch(patches, 3, index, y.a);
			}
			return;

		case 1:
			_VirtualDom_diffNodes(x, y, patches, index, _VirtualDom_diffKids);
			return;

		case 2:
			_VirtualDom_diffNodes(x, y, patches, index, _VirtualDom_diffKeyedKids);
			return;

		case 3:
			if (x.h !== y.h)
			{
				_VirtualDom_pushPatch(patches, 0, index, y);
				return;
			}

			var factsDiff = _VirtualDom_diffFacts(x.d, y.d);
			factsDiff && _VirtualDom_pushPatch(patches, 4, index, factsDiff);

			var patch = y.i(x.g, y.g);
			patch && _VirtualDom_pushPatch(patches, 5, index, patch);

			return;
	}
}

// assumes the incoming arrays are the same length
function _VirtualDom_pairwiseRefEqual(as, bs)
{
	for (var i = 0; i < as.length; i++)
	{
		if (as[i] !== bs[i])
		{
			return false;
		}
	}

	return true;
}

function _VirtualDom_diffNodes(x, y, patches, index, diffKids)
{
	// Bail if obvious indicators have changed. Implies more serious
	// structural changes such that it's not worth it to diff.
	if (x.c !== y.c || x.f !== y.f)
	{
		_VirtualDom_pushPatch(patches, 0, index, y);
		return;
	}

	var factsDiff = _VirtualDom_diffFacts(x.d, y.d);
	factsDiff && _VirtualDom_pushPatch(patches, 4, index, factsDiff);

	diffKids(x, y, patches, index);
}



// DIFF FACTS


// TODO Instead of creating a new diff object, it's possible to just test if
// there *is* a diff. During the actual patch, do the diff again and make the
// modifications directly. This way, there's no new allocations. Worth it?
function _VirtualDom_diffFacts(x, y, category)
{
	var diff;

	// look for changes and removals
	for (var xKey in x)
	{
		if (xKey === 'a1' || xKey === 'a0' || xKey === 'a3' || xKey === 'a4')
		{
			var subDiff = _VirtualDom_diffFacts(x[xKey], y[xKey] || {}, xKey);
			if (subDiff)
			{
				diff = diff || {};
				diff[xKey] = subDiff;
			}
			continue;
		}

		// remove if not in the new facts
		if (!(xKey in y))
		{
			diff = diff || {};
			diff[xKey] =
				!category
					? (typeof x[xKey] === 'string' ? '' : null)
					:
				(category === 'a1')
					? ''
					:
				(category === 'a0' || category === 'a3')
					? undefined
					:
				{ f: x[xKey].f, o: undefined };

			continue;
		}

		var xValue = x[xKey];
		var yValue = y[xKey];

		// reference equal, so don't worry about it
		if (xValue === yValue && xKey !== 'value' && xKey !== 'checked'
			|| category === 'a0' && _VirtualDom_equalEvents(xValue, yValue))
		{
			continue;
		}

		diff = diff || {};
		diff[xKey] = yValue;
	}

	// add new stuff
	for (var yKey in y)
	{
		if (!(yKey in x))
		{
			diff = diff || {};
			diff[yKey] = y[yKey];
		}
	}

	return diff;
}



// DIFF KIDS


function _VirtualDom_diffKids(xParent, yParent, patches, index)
{
	var xKids = xParent.e;
	var yKids = yParent.e;

	var xLen = xKids.length;
	var yLen = yKids.length;

	// FIGURE OUT IF THERE ARE INSERTS OR REMOVALS

	if (xLen > yLen)
	{
		_VirtualDom_pushPatch(patches, 6, index, {
			v: yLen,
			i: xLen - yLen
		});
	}
	else if (xLen < yLen)
	{
		_VirtualDom_pushPatch(patches, 7, index, {
			v: xLen,
			e: yKids
		});
	}

	// PAIRWISE DIFF EVERYTHING ELSE

	for (var minLen = xLen < yLen ? xLen : yLen, i = 0; i < minLen; i++)
	{
		var xKid = xKids[i];
		_VirtualDom_diffHelp(xKid, yKids[i], patches, ++index);
		index += xKid.b || 0;
	}
}



// KEYED DIFF


function _VirtualDom_diffKeyedKids(xParent, yParent, patches, rootIndex)
{
	var localPatches = [];

	var changes = {}; // Dict String Entry
	var inserts = []; // Array { index : Int, entry : Entry }
	// type Entry = { tag : String, vnode : VNode, index : Int, data : _ }

	var xKids = xParent.e;
	var yKids = yParent.e;
	var xLen = xKids.length;
	var yLen = yKids.length;
	var xIndex = 0;
	var yIndex = 0;

	var index = rootIndex;

	while (xIndex < xLen && yIndex < yLen)
	{
		var x = xKids[xIndex];
		var y = yKids[yIndex];

		var xKey = x.a;
		var yKey = y.a;
		var xNode = x.b;
		var yNode = y.b;

		var newMatch = undefined;
		var oldMatch = undefined;

		// check if keys match

		if (xKey === yKey)
		{
			index++;
			_VirtualDom_diffHelp(xNode, yNode, localPatches, index);
			index += xNode.b || 0;

			xIndex++;
			yIndex++;
			continue;
		}

		// look ahead 1 to detect insertions and removals.

		var xNext = xKids[xIndex + 1];
		var yNext = yKids[yIndex + 1];

		if (xNext)
		{
			var xNextKey = xNext.a;
			var xNextNode = xNext.b;
			oldMatch = yKey === xNextKey;
		}

		if (yNext)
		{
			var yNextKey = yNext.a;
			var yNextNode = yNext.b;
			newMatch = xKey === yNextKey;
		}


		// swap x and y
		if (newMatch && oldMatch)
		{
			index++;
			_VirtualDom_diffHelp(xNode, yNextNode, localPatches, index);
			_VirtualDom_insertNode(changes, localPatches, xKey, yNode, yIndex, inserts);
			index += xNode.b || 0;

			index++;
			_VirtualDom_removeNode(changes, localPatches, xKey, xNextNode, index);
			index += xNextNode.b || 0;

			xIndex += 2;
			yIndex += 2;
			continue;
		}

		// insert y
		if (newMatch)
		{
			index++;
			_VirtualDom_insertNode(changes, localPatches, yKey, yNode, yIndex, inserts);
			_VirtualDom_diffHelp(xNode, yNextNode, localPatches, index);
			index += xNode.b || 0;

			xIndex += 1;
			yIndex += 2;
			continue;
		}

		// remove x
		if (oldMatch)
		{
			index++;
			_VirtualDom_removeNode(changes, localPatches, xKey, xNode, index);
			index += xNode.b || 0;

			index++;
			_VirtualDom_diffHelp(xNextNode, yNode, localPatches, index);
			index += xNextNode.b || 0;

			xIndex += 2;
			yIndex += 1;
			continue;
		}

		// remove x, insert y
		if (xNext && xNextKey === yNextKey)
		{
			index++;
			_VirtualDom_removeNode(changes, localPatches, xKey, xNode, index);
			_VirtualDom_insertNode(changes, localPatches, yKey, yNode, yIndex, inserts);
			index += xNode.b || 0;

			index++;
			_VirtualDom_diffHelp(xNextNode, yNextNode, localPatches, index);
			index += xNextNode.b || 0;

			xIndex += 2;
			yIndex += 2;
			continue;
		}

		break;
	}

	// eat up any remaining nodes with removeNode and insertNode

	while (xIndex < xLen)
	{
		index++;
		var x = xKids[xIndex];
		var xNode = x.b;
		_VirtualDom_removeNode(changes, localPatches, x.a, xNode, index);
		index += xNode.b || 0;
		xIndex++;
	}

	while (yIndex < yLen)
	{
		var endInserts = endInserts || [];
		var y = yKids[yIndex];
		_VirtualDom_insertNode(changes, localPatches, y.a, y.b, undefined, endInserts);
		yIndex++;
	}

	if (localPatches.length > 0 || inserts.length > 0 || endInserts)
	{
		_VirtualDom_pushPatch(patches, 8, rootIndex, {
			w: localPatches,
			x: inserts,
			y: endInserts
		});
	}
}



// CHANGES FROM KEYED DIFF


var _VirtualDom_POSTFIX = '_elmW6BL';


function _VirtualDom_insertNode(changes, localPatches, key, vnode, yIndex, inserts)
{
	var entry = changes[key];

	// never seen this key before
	if (!entry)
	{
		entry = {
			c: 0,
			z: vnode,
			r: yIndex,
			s: undefined
		};

		inserts.push({ r: yIndex, A: entry });
		changes[key] = entry;

		return;
	}

	// this key was removed earlier, a match!
	if (entry.c === 1)
	{
		inserts.push({ r: yIndex, A: entry });

		entry.c = 2;
		var subPatches = [];
		_VirtualDom_diffHelp(entry.z, vnode, subPatches, entry.r);
		entry.r = yIndex;
		entry.s.s = {
			w: subPatches,
			A: entry
		};

		return;
	}

	// this key has already been inserted or moved, a duplicate!
	_VirtualDom_insertNode(changes, localPatches, key + _VirtualDom_POSTFIX, vnode, yIndex, inserts);
}


function _VirtualDom_removeNode(changes, localPatches, key, vnode, index)
{
	var entry = changes[key];

	// never seen this key before
	if (!entry)
	{
		var patch = _VirtualDom_pushPatch(localPatches, 9, index, undefined);

		changes[key] = {
			c: 1,
			z: vnode,
			r: index,
			s: patch
		};

		return;
	}

	// this key was inserted earlier, a match!
	if (entry.c === 0)
	{
		entry.c = 2;
		var subPatches = [];
		_VirtualDom_diffHelp(vnode, entry.z, subPatches, index);

		_VirtualDom_pushPatch(localPatches, 9, index, {
			w: subPatches,
			A: entry
		});

		return;
	}

	// this key has already been removed or moved, a duplicate!
	_VirtualDom_removeNode(changes, localPatches, key + _VirtualDom_POSTFIX, vnode, index);
}



// ADD DOM NODES
//
// Each DOM node has an "index" assigned in order of traversal. It is important
// to minimize our crawl over the actual DOM, so these indexes (along with the
// descendantsCount of virtual nodes) let us skip touching entire subtrees of
// the DOM if we know there are no patches there.


function _VirtualDom_addDomNodes(domNode, vNode, patches, eventNode)
{
	_VirtualDom_addDomNodesHelp(domNode, vNode, patches, 0, 0, vNode.b, eventNode);
}


// assumes `patches` is non-empty and indexes increase monotonically.
function _VirtualDom_addDomNodesHelp(domNode, vNode, patches, i, low, high, eventNode)
{
	var patch = patches[i];
	var index = patch.r;

	while (index === low)
	{
		var patchType = patch.$;

		if (patchType === 1)
		{
			_VirtualDom_addDomNodes(domNode, vNode.k, patch.s, eventNode);
		}
		else if (patchType === 8)
		{
			patch.t = domNode;
			patch.u = eventNode;

			var subPatches = patch.s.w;
			if (subPatches.length > 0)
			{
				_VirtualDom_addDomNodesHelp(domNode, vNode, subPatches, 0, low, high, eventNode);
			}
		}
		else if (patchType === 9)
		{
			patch.t = domNode;
			patch.u = eventNode;

			var data = patch.s;
			if (data)
			{
				data.A.s = domNode;
				var subPatches = data.w;
				if (subPatches.length > 0)
				{
					_VirtualDom_addDomNodesHelp(domNode, vNode, subPatches, 0, low, high, eventNode);
				}
			}
		}
		else
		{
			patch.t = domNode;
			patch.u = eventNode;
		}

		i++;

		if (!(patch = patches[i]) || (index = patch.r) > high)
		{
			return i;
		}
	}

	var tag = vNode.$;

	if (tag === 4)
	{
		var subNode = vNode.k;

		while (subNode.$ === 4)
		{
			subNode = subNode.k;
		}

		return _VirtualDom_addDomNodesHelp(domNode, subNode, patches, i, low + 1, high, domNode.elm_event_node_ref);
	}

	// tag must be 1 or 2 at this point

	var vKids = vNode.e;
	var childNodes = domNode.childNodes;
	for (var j = 0; j < vKids.length; j++)
	{
		low++;
		var vKid = tag === 1 ? vKids[j] : vKids[j].b;
		var nextLow = low + (vKid.b || 0);
		if (low <= index && index <= nextLow)
		{
			i = _VirtualDom_addDomNodesHelp(childNodes[j], vKid, patches, i, low, nextLow, eventNode);
			if (!(patch = patches[i]) || (index = patch.r) > high)
			{
				return i;
			}
		}
		low = nextLow;
	}
	return i;
}



// APPLY PATCHES


function _VirtualDom_applyPatches(rootDomNode, oldVirtualNode, patches, eventNode)
{
	if (patches.length === 0)
	{
		return rootDomNode;
	}

	_VirtualDom_addDomNodes(rootDomNode, oldVirtualNode, patches, eventNode);
	return _VirtualDom_applyPatchesHelp(rootDomNode, patches);
}

function _VirtualDom_applyPatchesHelp(rootDomNode, patches)
{
	for (var i = 0; i < patches.length; i++)
	{
		var patch = patches[i];
		var localDomNode = patch.t
		var newNode = _VirtualDom_applyPatch(localDomNode, patch);
		if (localDomNode === rootDomNode)
		{
			rootDomNode = newNode;
		}
	}
	return rootDomNode;
}

function _VirtualDom_applyPatch(domNode, patch)
{
	switch (patch.$)
	{
		case 0:
			return _VirtualDom_applyPatchRedraw(domNode, patch.s, patch.u);

		case 4:
			_VirtualDom_applyFacts(domNode, patch.u, patch.s);
			return domNode;

		case 3:
			domNode.replaceData(0, domNode.length, patch.s);
			return domNode;

		case 1:
			return _VirtualDom_applyPatchesHelp(domNode, patch.s);

		case 2:
			if (domNode.elm_event_node_ref)
			{
				domNode.elm_event_node_ref.j = patch.s;
			}
			else
			{
				domNode.elm_event_node_ref = { j: patch.s, p: patch.u };
			}
			return domNode;

		case 6:
			var data = patch.s;
			for (var i = 0; i < data.i; i++)
			{
				domNode.removeChild(domNode.childNodes[data.v]);
			}
			return domNode;

		case 7:
			var data = patch.s;
			var kids = data.e;
			var i = data.v;
			var theEnd = domNode.childNodes[i];
			for (; i < kids.length; i++)
			{
				domNode.insertBefore(_VirtualDom_render(kids[i], patch.u), theEnd);
			}
			return domNode;

		case 9:
			var data = patch.s;
			if (!data)
			{
				domNode.parentNode.removeChild(domNode);
				return domNode;
			}
			var entry = data.A;
			if (typeof entry.r !== 'undefined')
			{
				domNode.parentNode.removeChild(domNode);
			}
			entry.s = _VirtualDom_applyPatchesHelp(domNode, data.w);
			return domNode;

		case 8:
			return _VirtualDom_applyPatchReorder(domNode, patch);

		case 5:
			return patch.s(domNode);

		default:
			_Debug_crash(10); // 'Ran into an unknown patch!'
	}
}


function _VirtualDom_applyPatchRedraw(domNode, vNode, eventNode)
{
	var parentNode = domNode.parentNode;
	var newNode = _VirtualDom_render(vNode, eventNode);

	if (!newNode.elm_event_node_ref)
	{
		newNode.elm_event_node_ref = domNode.elm_event_node_ref;
	}

	if (parentNode && newNode !== domNode)
	{
		parentNode.replaceChild(newNode, domNode);
	}
	return newNode;
}


function _VirtualDom_applyPatchReorder(domNode, patch)
{
	var data = patch.s;

	// remove end inserts
	var frag = _VirtualDom_applyPatchReorderEndInsertsHelp(data.y, patch);

	// removals
	domNode = _VirtualDom_applyPatchesHelp(domNode, data.w);

	// inserts
	var inserts = data.x;
	for (var i = 0; i < inserts.length; i++)
	{
		var insert = inserts[i];
		var entry = insert.A;
		var node = entry.c === 2
			? entry.s
			: _VirtualDom_render(entry.z, patch.u);
		domNode.insertBefore(node, domNode.childNodes[insert.r]);
	}

	// add end inserts
	if (frag)
	{
		_VirtualDom_appendChild(domNode, frag);
	}

	return domNode;
}


function _VirtualDom_applyPatchReorderEndInsertsHelp(endInserts, patch)
{
	if (!endInserts)
	{
		return;
	}

	var frag = _VirtualDom_doc.createDocumentFragment();
	for (var i = 0; i < endInserts.length; i++)
	{
		var insert = endInserts[i];
		var entry = insert.A;
		_VirtualDom_appendChild(frag, entry.c === 2
			? entry.s
			: _VirtualDom_render(entry.z, patch.u)
		);
	}
	return frag;
}


function _VirtualDom_virtualize(node)
{
	// TEXT NODES

	if (node.nodeType === 3)
	{
		return _VirtualDom_text(node.textContent);
	}


	// WEIRD NODES

	if (node.nodeType !== 1)
	{
		return _VirtualDom_text('');
	}


	// ELEMENT NODES

	var attrList = _List_Nil;
	var attrs = node.attributes;
	for (var i = attrs.length; i--; )
	{
		var attr = attrs[i];
		var name = attr.name;
		var value = attr.value;
		attrList = _List_Cons( A2(_VirtualDom_attribute, name, value), attrList );
	}

	var tag = node.tagName.toLowerCase();
	var kidList = _List_Nil;
	var kids = node.childNodes;

	for (var i = kids.length; i--; )
	{
		kidList = _List_Cons(_VirtualDom_virtualize(kids[i]), kidList);
	}
	return A3(_VirtualDom_node, tag, attrList, kidList);
}

function _VirtualDom_dekey(keyedNode)
{
	var keyedKids = keyedNode.e;
	var len = keyedKids.length;
	var kids = new Array(len);
	for (var i = 0; i < len; i++)
	{
		kids[i] = keyedKids[i].b;
	}

	return {
		$: 1,
		c: keyedNode.c,
		d: keyedNode.d,
		e: kids,
		f: keyedNode.f,
		b: keyedNode.b
	};
}




// ELEMENT


var _Debugger_element;

var _Browser_element = _Debugger_element || F4(function(impl, flagDecoder, debugMetadata, args)
{
	return _Platform_initialize(
		flagDecoder,
		args,
		impl.dM,
		impl.eK,
		impl.ey,
		function(sendToApp, initialModel) {
			var view = impl.eR;
			/**/
			var domNode = args['node'];
			//*/
			/**_UNUSED/
			var domNode = args && args['node'] ? args['node'] : _Debug_crash(0);
			//*/
			var currNode = _VirtualDom_virtualize(domNode);

			return _Browser_makeAnimator(initialModel, function(model)
			{
				var nextNode = view(model);
				var patches = _VirtualDom_diff(currNode, nextNode);
				domNode = _VirtualDom_applyPatches(domNode, currNode, patches, sendToApp);
				currNode = nextNode;
			});
		}
	);
});



// DOCUMENT


var _Debugger_document;

var _Browser_document = _Debugger_document || F4(function(impl, flagDecoder, debugMetadata, args)
{
	return _Platform_initialize(
		flagDecoder,
		args,
		impl.dM,
		impl.eK,
		impl.ey,
		function(sendToApp, initialModel) {
			var divertHrefToApp = impl.bU && impl.bU(sendToApp)
			var view = impl.eR;
			var title = _VirtualDom_doc.title;
			var bodyNode = _VirtualDom_doc.body;
			var currNode = _VirtualDom_virtualize(bodyNode);
			return _Browser_makeAnimator(initialModel, function(model)
			{
				_VirtualDom_divertHrefToApp = divertHrefToApp;
				var doc = view(model);
				var nextNode = _VirtualDom_node('body')(_List_Nil)(doc.c8);
				var patches = _VirtualDom_diff(currNode, nextNode);
				bodyNode = _VirtualDom_applyPatches(bodyNode, currNode, patches, sendToApp);
				currNode = nextNode;
				_VirtualDom_divertHrefToApp = 0;
				(title !== doc.eE) && (_VirtualDom_doc.title = title = doc.eE);
			});
		}
	);
});



// ANIMATION


var _Browser_cancelAnimationFrame =
	typeof cancelAnimationFrame !== 'undefined'
		? cancelAnimationFrame
		: function(id) { clearTimeout(id); };

var _Browser_requestAnimationFrame =
	typeof requestAnimationFrame !== 'undefined'
		? requestAnimationFrame
		: function(callback) { return setTimeout(callback, 1000 / 60); };


function _Browser_makeAnimator(model, draw)
{
	draw(model);

	var state = 0;

	function updateIfNeeded()
	{
		state = state === 1
			? 0
			: ( _Browser_requestAnimationFrame(updateIfNeeded), draw(model), 1 );
	}

	return function(nextModel, isSync)
	{
		model = nextModel;

		isSync
			? ( draw(model),
				state === 2 && (state = 1)
				)
			: ( state === 0 && _Browser_requestAnimationFrame(updateIfNeeded),
				state = 2
				);
	};
}



// APPLICATION


function _Browser_application(impl)
{
	var onUrlChange = impl.ec;
	var onUrlRequest = impl.ed;
	var key = function() { key.a(onUrlChange(_Browser_getUrl())); };

	return _Browser_document({
		bU: function(sendToApp)
		{
			key.a = sendToApp;
			_Browser_window.addEventListener('popstate', key);
			_Browser_window.navigator.userAgent.indexOf('Trident') < 0 || _Browser_window.addEventListener('hashchange', key);

			return F2(function(domNode, event)
			{
				if (!event.ctrlKey && !event.metaKey && !event.shiftKey && event.button < 1 && !domNode.target && !domNode.hasAttribute('download'))
				{
					event.preventDefault();
					var href = domNode.href;
					var curr = _Browser_getUrl();
					var next = $elm$url$Url$fromString(href).a;
					sendToApp(onUrlRequest(
						(next
							&& curr.ei === next.ei
							&& curr.dI === next.dI
							&& curr.eh.a === next.eh.a
						)
							? $elm$browser$Browser$Internal(next)
							: $elm$browser$Browser$External(href)
					));
				}
			});
		},
		dM: function(flags)
		{
			return A3(impl.dM, flags, _Browser_getUrl(), key);
		},
		eR: impl.eR,
		eK: impl.eK,
		ey: impl.ey
	});
}

function _Browser_getUrl()
{
	return $elm$url$Url$fromString(_VirtualDom_doc.location.href).a || _Debug_crash(1);
}

var _Browser_go = F2(function(key, n)
{
	return A2($elm$core$Task$perform, $elm$core$Basics$never, _Scheduler_binding(function() {
		n && history.go(n);
		key();
	}));
});

var _Browser_pushUrl = F2(function(key, url)
{
	return A2($elm$core$Task$perform, $elm$core$Basics$never, _Scheduler_binding(function() {
		history.pushState({}, '', url);
		key();
	}));
});

var _Browser_replaceUrl = F2(function(key, url)
{
	return A2($elm$core$Task$perform, $elm$core$Basics$never, _Scheduler_binding(function() {
		history.replaceState({}, '', url);
		key();
	}));
});



// GLOBAL EVENTS


var _Browser_fakeNode = { addEventListener: function() {}, removeEventListener: function() {} };
var _Browser_doc = typeof document !== 'undefined' ? document : _Browser_fakeNode;
var _Browser_window = typeof window !== 'undefined' ? window : _Browser_fakeNode;

var _Browser_on = F3(function(node, eventName, sendToSelf)
{
	return _Scheduler_spawn(_Scheduler_binding(function(callback)
	{
		function handler(event)	{ _Scheduler_rawSpawn(sendToSelf(event)); }
		node.addEventListener(eventName, handler, _VirtualDom_passiveSupported && { passive: true });
		return function() { node.removeEventListener(eventName, handler); };
	}));
});

var _Browser_decodeEvent = F2(function(decoder, event)
{
	var result = _Json_runHelp(decoder, event);
	return $elm$core$Result$isOk(result) ? $elm$core$Maybe$Just(result.a) : $elm$core$Maybe$Nothing;
});



// PAGE VISIBILITY


function _Browser_visibilityInfo()
{
	return (typeof _VirtualDom_doc.hidden !== 'undefined')
		? { dH: 'hidden', db: 'visibilitychange' }
		:
	(typeof _VirtualDom_doc.mozHidden !== 'undefined')
		? { dH: 'mozHidden', db: 'mozvisibilitychange' }
		:
	(typeof _VirtualDom_doc.msHidden !== 'undefined')
		? { dH: 'msHidden', db: 'msvisibilitychange' }
		:
	(typeof _VirtualDom_doc.webkitHidden !== 'undefined')
		? { dH: 'webkitHidden', db: 'webkitvisibilitychange' }
		: { dH: 'hidden', db: 'visibilitychange' };
}



// ANIMATION FRAMES


function _Browser_rAF()
{
	return _Scheduler_binding(function(callback)
	{
		var id = _Browser_requestAnimationFrame(function() {
			callback(_Scheduler_succeed(Date.now()));
		});

		return function() {
			_Browser_cancelAnimationFrame(id);
		};
	});
}


function _Browser_now()
{
	return _Scheduler_binding(function(callback)
	{
		callback(_Scheduler_succeed(Date.now()));
	});
}



// DOM STUFF


function _Browser_withNode(id, doStuff)
{
	return _Scheduler_binding(function(callback)
	{
		_Browser_requestAnimationFrame(function() {
			var node = document.getElementById(id);
			callback(node
				? _Scheduler_succeed(doStuff(node))
				: _Scheduler_fail($elm$browser$Browser$Dom$NotFound(id))
			);
		});
	});
}


function _Browser_withWindow(doStuff)
{
	return _Scheduler_binding(function(callback)
	{
		_Browser_requestAnimationFrame(function() {
			callback(_Scheduler_succeed(doStuff()));
		});
	});
}


// FOCUS and BLUR


var _Browser_call = F2(function(functionName, id)
{
	return _Browser_withNode(id, function(node) {
		node[functionName]();
		return _Utils_Tuple0;
	});
});



// WINDOW VIEWPORT


function _Browser_getViewport()
{
	return {
		cC: _Browser_getScene(),
		cR: {
			cU: _Browser_window.pageXOffset,
			cV: _Browser_window.pageYOffset,
			cT: _Browser_doc.documentElement.clientWidth,
			ce: _Browser_doc.documentElement.clientHeight
		}
	};
}

function _Browser_getScene()
{
	var body = _Browser_doc.body;
	var elem = _Browser_doc.documentElement;
	return {
		cT: Math.max(body.scrollWidth, body.offsetWidth, elem.scrollWidth, elem.offsetWidth, elem.clientWidth),
		ce: Math.max(body.scrollHeight, body.offsetHeight, elem.scrollHeight, elem.offsetHeight, elem.clientHeight)
	};
}

var _Browser_setViewport = F2(function(x, y)
{
	return _Browser_withWindow(function()
	{
		_Browser_window.scroll(x, y);
		return _Utils_Tuple0;
	});
});



// ELEMENT VIEWPORT


function _Browser_getViewportOf(id)
{
	return _Browser_withNode(id, function(node)
	{
		return {
			cC: {
				cT: node.scrollWidth,
				ce: node.scrollHeight
			},
			cR: {
				cU: node.scrollLeft,
				cV: node.scrollTop,
				cT: node.clientWidth,
				ce: node.clientHeight
			}
		};
	});
}


var _Browser_setViewportOf = F3(function(id, x, y)
{
	return _Browser_withNode(id, function(node)
	{
		node.scrollLeft = x;
		node.scrollTop = y;
		return _Utils_Tuple0;
	});
});



// ELEMENT


function _Browser_getElement(id)
{
	return _Browser_withNode(id, function(node)
	{
		var rect = node.getBoundingClientRect();
		var x = _Browser_window.pageXOffset;
		var y = _Browser_window.pageYOffset;
		return {
			cC: _Browser_getScene(),
			cR: {
				cU: x,
				cV: y,
				cT: _Browser_doc.documentElement.clientWidth,
				ce: _Browser_doc.documentElement.clientHeight
			},
			du: {
				cU: x + rect.left,
				cV: y + rect.top,
				cT: rect.width,
				ce: rect.height
			}
		};
	});
}



// LOAD and RELOAD


function _Browser_reload(skipCache)
{
	return A2($elm$core$Task$perform, $elm$core$Basics$never, _Scheduler_binding(function(callback)
	{
		_VirtualDom_doc.location.reload(skipCache);
	}));
}

function _Browser_load(url)
{
	return A2($elm$core$Task$perform, $elm$core$Basics$never, _Scheduler_binding(function(callback)
	{
		try
		{
			_Browser_window.location = url;
		}
		catch(err)
		{
			// Only Firefox can throw a NS_ERROR_MALFORMED_URI exception here.
			// Other browsers reload the page, so let's be consistent about that.
			_VirtualDom_doc.location.reload(false);
		}
	}));
}


function _Url_percentEncode(string)
{
	return encodeURIComponent(string);
}

function _Url_percentDecode(string)
{
	try
	{
		return $elm$core$Maybe$Just(decodeURIComponent(string));
	}
	catch (e)
	{
		return $elm$core$Maybe$Nothing;
	}
}


function _Time_now(millisToPosix)
{
	return _Scheduler_binding(function(callback)
	{
		callback(_Scheduler_succeed(millisToPosix(Date.now())));
	});
}

var _Time_setInterval = F2(function(interval, task)
{
	return _Scheduler_binding(function(callback)
	{
		var id = setInterval(function() { _Scheduler_rawSpawn(task); }, interval);
		return function() { clearInterval(id); };
	});
});

function _Time_here()
{
	return _Scheduler_binding(function(callback)
	{
		callback(_Scheduler_succeed(
			A2($elm$time$Time$customZone, -(new Date().getTimezoneOffset()), _List_Nil)
		));
	});
}


function _Time_getZoneName()
{
	return _Scheduler_binding(function(callback)
	{
		try
		{
			var name = $elm$time$Time$Name(Intl.DateTimeFormat().resolvedOptions().timeZone);
		}
		catch (e)
		{
			var name = $elm$time$Time$Offset(new Date().getTimezoneOffset());
		}
		callback(_Scheduler_succeed(name));
	});
}



// SEND REQUEST

var _Http_toTask = F3(function(router, toTask, request)
{
	return _Scheduler_binding(function(callback)
	{
		function done(response) {
			callback(toTask(request.dw.a(response)));
		}

		var xhr = new XMLHttpRequest();
		xhr.addEventListener('error', function() { done($elm$http$Http$NetworkError_); });
		xhr.addEventListener('timeout', function() { done($elm$http$Http$Timeout_); });
		xhr.addEventListener('load', function() { done(_Http_toResponse(request.dw.b, xhr)); });
		$elm$core$Maybe$isJust(request.eG) && _Http_track(router, xhr, request.eG.a);

		try {
			xhr.open(request.d0, request.bZ, true);
		} catch (e) {
			return done($elm$http$Http$BadUrl_(request.bZ));
		}

		_Http_configureRequest(xhr, request);

		request.c8.a && xhr.setRequestHeader('Content-Type', request.c8.a);
		xhr.send(request.c8.b);

		return function() { xhr.c = true; xhr.abort(); };
	});
});


// CONFIGURE

function _Http_configureRequest(xhr, request)
{
	for (var headers = request.dG; headers.b; headers = headers.b) // WHILE_CONS
	{
		xhr.setRequestHeader(headers.a.a, headers.a.b);
	}
	xhr.timeout = request.eD.a || 0;
	xhr.responseType = request.dw.d;
	xhr.withCredentials = request.c$;
}


// RESPONSES

function _Http_toResponse(toBody, xhr)
{
	return A2(
		200 <= xhr.status && xhr.status < 300 ? $elm$http$Http$GoodStatus_ : $elm$http$Http$BadStatus_,
		_Http_toMetadata(xhr),
		toBody(xhr.response)
	);
}


// METADATA

function _Http_toMetadata(xhr)
{
	return {
		bZ: xhr.responseURL,
		cI: xhr.status,
		ex: xhr.statusText,
		dG: _Http_parseHeaders(xhr.getAllResponseHeaders())
	};
}


// HEADERS

function _Http_parseHeaders(rawHeaders)
{
	if (!rawHeaders)
	{
		return $elm$core$Dict$empty;
	}

	var headers = $elm$core$Dict$empty;
	var headerPairs = rawHeaders.split('\r\n');
	for (var i = headerPairs.length; i--; )
	{
		var headerPair = headerPairs[i];
		var index = headerPair.indexOf(': ');
		if (index > 0)
		{
			var key = headerPair.substring(0, index);
			var value = headerPair.substring(index + 2);

			headers = A3($elm$core$Dict$update, key, function(oldValue) {
				return $elm$core$Maybe$Just($elm$core$Maybe$isJust(oldValue)
					? value + ', ' + oldValue.a
					: value
				);
			}, headers);
		}
	}
	return headers;
}


// EXPECT

var _Http_expect = F3(function(type, toBody, toValue)
{
	return {
		$: 0,
		d: type,
		b: toBody,
		a: toValue
	};
});

var _Http_mapExpect = F2(function(func, expect)
{
	return {
		$: 0,
		d: expect.d,
		b: expect.b,
		a: function(x) { return func(expect.a(x)); }
	};
});

function _Http_toDataView(arrayBuffer)
{
	return new DataView(arrayBuffer);
}


// BODY and PARTS

var _Http_emptyBody = { $: 0 };
var _Http_pair = F2(function(a, b) { return { $: 0, a: a, b: b }; });

function _Http_toFormData(parts)
{
	for (var formData = new FormData(); parts.b; parts = parts.b) // WHILE_CONS
	{
		var part = parts.a;
		formData.append(part.a, part.b);
	}
	return formData;
}

var _Http_bytesToBlob = F2(function(mime, bytes)
{
	return new Blob([bytes], { type: mime });
});


// PROGRESS

function _Http_track(router, xhr, tracker)
{
	// TODO check out lengthComputable on loadstart event

	xhr.upload.addEventListener('progress', function(event) {
		if (xhr.c) { return; }
		_Scheduler_rawSpawn(A2($elm$core$Platform$sendToSelf, router, _Utils_Tuple2(tracker, $elm$http$Http$Sending({
			ev: event.loaded,
			cF: event.total
		}))));
	});
	xhr.addEventListener('progress', function(event) {
		if (xhr.c) { return; }
		_Scheduler_rawSpawn(A2($elm$core$Platform$sendToSelf, router, _Utils_Tuple2(tracker, $elm$http$Http$Receiving({
			el: event.loaded,
			cF: event.lengthComputable ? $elm$core$Maybe$Just(event.total) : $elm$core$Maybe$Nothing
		}))));
	});
}


// DECODER

var _File_decoder = _Json_decodePrim(function(value) {
	// NOTE: checks if `File` exists in case this is run on node
	return (typeof File !== 'undefined' && value instanceof File)
		? $elm$core$Result$Ok(value)
		: _Json_expecting('a FILE', value);
});


// METADATA

function _File_name(file) { return file.name; }
function _File_mime(file) { return file.type; }
function _File_size(file) { return file.size; }

function _File_lastModified(file)
{
	return $elm$time$Time$millisToPosix(file.lastModified);
}


// DOWNLOAD

var _File_downloadNode;

function _File_getDownloadNode()
{
	return _File_downloadNode || (_File_downloadNode = document.createElement('a'));
}

var _File_download = F3(function(name, mime, content)
{
	return _Scheduler_binding(function(callback)
	{
		var blob = new Blob([content], {type: mime});

		// for IE10+
		if (navigator.msSaveOrOpenBlob)
		{
			navigator.msSaveOrOpenBlob(blob, name);
			return;
		}

		// for HTML5
		var node = _File_getDownloadNode();
		var objectUrl = URL.createObjectURL(blob);
		node.href = objectUrl;
		node.download = name;
		_File_click(node);
		URL.revokeObjectURL(objectUrl);
	});
});

function _File_downloadUrl(href)
{
	return _Scheduler_binding(function(callback)
	{
		var node = _File_getDownloadNode();
		node.href = href;
		node.download = '';
		node.origin === location.origin || (node.target = '_blank');
		_File_click(node);
	});
}


// IE COMPATIBILITY

function _File_makeBytesSafeForInternetExplorer(bytes)
{
	// only needed by IE10 and IE11 to fix https://github.com/elm/file/issues/10
	// all other browsers can just run `new Blob([bytes])` directly with no problem
	//
	return new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

function _File_click(node)
{
	// only needed by IE10 and IE11 to fix https://github.com/elm/file/issues/11
	// all other browsers have MouseEvent and do not need this conditional stuff
	//
	if (typeof MouseEvent === 'function')
	{
		node.dispatchEvent(new MouseEvent('click'));
	}
	else
	{
		var event = document.createEvent('MouseEvents');
		event.initMouseEvent('click', true, true, window, 0, 0, 0, 0, 0, false, false, false, false, 0, null);
		document.body.appendChild(node);
		node.dispatchEvent(event);
		document.body.removeChild(node);
	}
}


// UPLOAD

var _File_node;

function _File_uploadOne(mimes)
{
	return _Scheduler_binding(function(callback)
	{
		_File_node = document.createElement('input');
		_File_node.type = 'file';
		_File_node.accept = A2($elm$core$String$join, ',', mimes);
		_File_node.addEventListener('change', function(event)
		{
			callback(_Scheduler_succeed(event.target.files[0]));
		});
		_File_click(_File_node);
	});
}

function _File_uploadOneOrMore(mimes)
{
	return _Scheduler_binding(function(callback)
	{
		_File_node = document.createElement('input');
		_File_node.type = 'file';
		_File_node.multiple = true;
		_File_node.accept = A2($elm$core$String$join, ',', mimes);
		_File_node.addEventListener('change', function(event)
		{
			var elmFiles = _List_fromArray(event.target.files);
			callback(_Scheduler_succeed(_Utils_Tuple2(elmFiles.a, elmFiles.b)));
		});
		_File_click(_File_node);
	});
}


// CONTENT

function _File_toString(blob)
{
	return _Scheduler_binding(function(callback)
	{
		var reader = new FileReader();
		reader.addEventListener('loadend', function() {
			callback(_Scheduler_succeed(reader.result));
		});
		reader.readAsText(blob);
		return function() { reader.abort(); };
	});
}

function _File_toBytes(blob)
{
	return _Scheduler_binding(function(callback)
	{
		var reader = new FileReader();
		reader.addEventListener('loadend', function() {
			callback(_Scheduler_succeed(new DataView(reader.result)));
		});
		reader.readAsArrayBuffer(blob);
		return function() { reader.abort(); };
	});
}

function _File_toUrl(blob)
{
	return _Scheduler_binding(function(callback)
	{
		var reader = new FileReader();
		reader.addEventListener('loadend', function() {
			callback(_Scheduler_succeed(reader.result));
		});
		reader.readAsDataURL(blob);
		return function() { reader.abort(); };
	});
}




var _Bitwise_and = F2(function(a, b)
{
	return a & b;
});

var _Bitwise_or = F2(function(a, b)
{
	return a | b;
});

var _Bitwise_xor = F2(function(a, b)
{
	return a ^ b;
});

function _Bitwise_complement(a)
{
	return ~a;
};

var _Bitwise_shiftLeftBy = F2(function(offset, a)
{
	return a << offset;
});

var _Bitwise_shiftRightBy = F2(function(offset, a)
{
	return a >> offset;
});

var _Bitwise_shiftRightZfBy = F2(function(offset, a)
{
	return a >>> offset;
});
var $author$project$Main$LinkClicked = function (a) {
	return {$: 0, a: a};
};
var $author$project$Main$UrlChanged = function (a) {
	return {$: 1, a: a};
};
var $elm$core$List$cons = _List_cons;
var $elm$core$Elm$JsArray$foldr = _JsArray_foldr;
var $elm$core$Array$foldr = F3(
	function (func, baseCase, _v0) {
		var tree = _v0.c;
		var tail = _v0.d;
		var helper = F2(
			function (node, acc) {
				if (!node.$) {
					var subTree = node.a;
					return A3($elm$core$Elm$JsArray$foldr, helper, acc, subTree);
				} else {
					var values = node.a;
					return A3($elm$core$Elm$JsArray$foldr, func, acc, values);
				}
			});
		return A3(
			$elm$core$Elm$JsArray$foldr,
			helper,
			A3($elm$core$Elm$JsArray$foldr, func, baseCase, tail),
			tree);
	});
var $elm$core$Array$toList = function (array) {
	return A3($elm$core$Array$foldr, $elm$core$List$cons, _List_Nil, array);
};
var $elm$core$Dict$foldr = F3(
	function (func, acc, t) {
		foldr:
		while (true) {
			if (t.$ === -2) {
				return acc;
			} else {
				var key = t.b;
				var value = t.c;
				var left = t.d;
				var right = t.e;
				var $temp$func = func,
					$temp$acc = A3(
					func,
					key,
					value,
					A3($elm$core$Dict$foldr, func, acc, right)),
					$temp$t = left;
				func = $temp$func;
				acc = $temp$acc;
				t = $temp$t;
				continue foldr;
			}
		}
	});
var $elm$core$Dict$toList = function (dict) {
	return A3(
		$elm$core$Dict$foldr,
		F3(
			function (key, value, list) {
				return A2(
					$elm$core$List$cons,
					_Utils_Tuple2(key, value),
					list);
			}),
		_List_Nil,
		dict);
};
var $elm$core$Dict$keys = function (dict) {
	return A3(
		$elm$core$Dict$foldr,
		F3(
			function (key, value, keyList) {
				return A2($elm$core$List$cons, key, keyList);
			}),
		_List_Nil,
		dict);
};
var $elm$core$Set$toList = function (_v0) {
	var dict = _v0;
	return $elm$core$Dict$keys(dict);
};
var $elm$core$Basics$EQ = 1;
var $elm$core$Basics$GT = 2;
var $elm$core$Basics$LT = 0;
var $elm$core$Result$Err = function (a) {
	return {$: 1, a: a};
};
var $elm$json$Json$Decode$Failure = F2(
	function (a, b) {
		return {$: 3, a: a, b: b};
	});
var $elm$json$Json$Decode$Field = F2(
	function (a, b) {
		return {$: 0, a: a, b: b};
	});
var $elm$json$Json$Decode$Index = F2(
	function (a, b) {
		return {$: 1, a: a, b: b};
	});
var $elm$core$Result$Ok = function (a) {
	return {$: 0, a: a};
};
var $elm$json$Json$Decode$OneOf = function (a) {
	return {$: 2, a: a};
};
var $elm$core$Basics$False = 1;
var $elm$core$Basics$add = _Basics_add;
var $elm$core$Maybe$Just = function (a) {
	return {$: 0, a: a};
};
var $elm$core$Maybe$Nothing = {$: 1};
var $elm$core$String$all = _String_all;
var $elm$core$Basics$and = _Basics_and;
var $elm$core$Basics$append = _Utils_append;
var $elm$json$Json$Encode$encode = _Json_encode;
var $elm$core$String$fromInt = _String_fromNumber;
var $elm$core$String$join = F2(
	function (sep, chunks) {
		return A2(
			_String_join,
			sep,
			_List_toArray(chunks));
	});
var $elm$core$String$split = F2(
	function (sep, string) {
		return _List_fromArray(
			A2(_String_split, sep, string));
	});
var $elm$json$Json$Decode$indent = function (str) {
	return A2(
		$elm$core$String$join,
		'\n    ',
		A2($elm$core$String$split, '\n', str));
};
var $elm$core$List$foldl = F3(
	function (func, acc, list) {
		foldl:
		while (true) {
			if (!list.b) {
				return acc;
			} else {
				var x = list.a;
				var xs = list.b;
				var $temp$func = func,
					$temp$acc = A2(func, x, acc),
					$temp$list = xs;
				func = $temp$func;
				acc = $temp$acc;
				list = $temp$list;
				continue foldl;
			}
		}
	});
var $elm$core$List$length = function (xs) {
	return A3(
		$elm$core$List$foldl,
		F2(
			function (_v0, i) {
				return i + 1;
			}),
		0,
		xs);
};
var $elm$core$List$map2 = _List_map2;
var $elm$core$Basics$le = _Utils_le;
var $elm$core$Basics$sub = _Basics_sub;
var $elm$core$List$rangeHelp = F3(
	function (lo, hi, list) {
		rangeHelp:
		while (true) {
			if (_Utils_cmp(lo, hi) < 1) {
				var $temp$lo = lo,
					$temp$hi = hi - 1,
					$temp$list = A2($elm$core$List$cons, hi, list);
				lo = $temp$lo;
				hi = $temp$hi;
				list = $temp$list;
				continue rangeHelp;
			} else {
				return list;
			}
		}
	});
var $elm$core$List$range = F2(
	function (lo, hi) {
		return A3($elm$core$List$rangeHelp, lo, hi, _List_Nil);
	});
var $elm$core$List$indexedMap = F2(
	function (f, xs) {
		return A3(
			$elm$core$List$map2,
			f,
			A2(
				$elm$core$List$range,
				0,
				$elm$core$List$length(xs) - 1),
			xs);
	});
var $elm$core$Char$toCode = _Char_toCode;
var $elm$core$Char$isLower = function (_char) {
	var code = $elm$core$Char$toCode(_char);
	return (97 <= code) && (code <= 122);
};
var $elm$core$Char$isUpper = function (_char) {
	var code = $elm$core$Char$toCode(_char);
	return (code <= 90) && (65 <= code);
};
var $elm$core$Basics$or = _Basics_or;
var $elm$core$Char$isAlpha = function (_char) {
	return $elm$core$Char$isLower(_char) || $elm$core$Char$isUpper(_char);
};
var $elm$core$Char$isDigit = function (_char) {
	var code = $elm$core$Char$toCode(_char);
	return (code <= 57) && (48 <= code);
};
var $elm$core$Char$isAlphaNum = function (_char) {
	return $elm$core$Char$isLower(_char) || ($elm$core$Char$isUpper(_char) || $elm$core$Char$isDigit(_char));
};
var $elm$core$List$reverse = function (list) {
	return A3($elm$core$List$foldl, $elm$core$List$cons, _List_Nil, list);
};
var $elm$core$String$uncons = _String_uncons;
var $elm$json$Json$Decode$errorOneOf = F2(
	function (i, error) {
		return '\n\n(' + ($elm$core$String$fromInt(i + 1) + (') ' + $elm$json$Json$Decode$indent(
			$elm$json$Json$Decode$errorToString(error))));
	});
var $elm$json$Json$Decode$errorToString = function (error) {
	return A2($elm$json$Json$Decode$errorToStringHelp, error, _List_Nil);
};
var $elm$json$Json$Decode$errorToStringHelp = F2(
	function (error, context) {
		errorToStringHelp:
		while (true) {
			switch (error.$) {
				case 0:
					var f = error.a;
					var err = error.b;
					var isSimple = function () {
						var _v1 = $elm$core$String$uncons(f);
						if (_v1.$ === 1) {
							return false;
						} else {
							var _v2 = _v1.a;
							var _char = _v2.a;
							var rest = _v2.b;
							return $elm$core$Char$isAlpha(_char) && A2($elm$core$String$all, $elm$core$Char$isAlphaNum, rest);
						}
					}();
					var fieldName = isSimple ? ('.' + f) : ('[\'' + (f + '\']'));
					var $temp$error = err,
						$temp$context = A2($elm$core$List$cons, fieldName, context);
					error = $temp$error;
					context = $temp$context;
					continue errorToStringHelp;
				case 1:
					var i = error.a;
					var err = error.b;
					var indexName = '[' + ($elm$core$String$fromInt(i) + ']');
					var $temp$error = err,
						$temp$context = A2($elm$core$List$cons, indexName, context);
					error = $temp$error;
					context = $temp$context;
					continue errorToStringHelp;
				case 2:
					var errors = error.a;
					if (!errors.b) {
						return 'Ran into a Json.Decode.oneOf with no possibilities' + function () {
							if (!context.b) {
								return '!';
							} else {
								return ' at json' + A2(
									$elm$core$String$join,
									'',
									$elm$core$List$reverse(context));
							}
						}();
					} else {
						if (!errors.b.b) {
							var err = errors.a;
							var $temp$error = err,
								$temp$context = context;
							error = $temp$error;
							context = $temp$context;
							continue errorToStringHelp;
						} else {
							var starter = function () {
								if (!context.b) {
									return 'Json.Decode.oneOf';
								} else {
									return 'The Json.Decode.oneOf at json' + A2(
										$elm$core$String$join,
										'',
										$elm$core$List$reverse(context));
								}
							}();
							var introduction = starter + (' failed in the following ' + ($elm$core$String$fromInt(
								$elm$core$List$length(errors)) + ' ways:'));
							return A2(
								$elm$core$String$join,
								'\n\n',
								A2(
									$elm$core$List$cons,
									introduction,
									A2($elm$core$List$indexedMap, $elm$json$Json$Decode$errorOneOf, errors)));
						}
					}
				default:
					var msg = error.a;
					var json = error.b;
					var introduction = function () {
						if (!context.b) {
							return 'Problem with the given value:\n\n';
						} else {
							return 'Problem with the value at json' + (A2(
								$elm$core$String$join,
								'',
								$elm$core$List$reverse(context)) + ':\n\n    ');
						}
					}();
					return introduction + ($elm$json$Json$Decode$indent(
						A2($elm$json$Json$Encode$encode, 4, json)) + ('\n\n' + msg));
			}
		}
	});
var $elm$core$Array$branchFactor = 32;
var $elm$core$Array$Array_elm_builtin = F4(
	function (a, b, c, d) {
		return {$: 0, a: a, b: b, c: c, d: d};
	});
var $elm$core$Elm$JsArray$empty = _JsArray_empty;
var $elm$core$Basics$ceiling = _Basics_ceiling;
var $elm$core$Basics$fdiv = _Basics_fdiv;
var $elm$core$Basics$logBase = F2(
	function (base, number) {
		return _Basics_log(number) / _Basics_log(base);
	});
var $elm$core$Basics$toFloat = _Basics_toFloat;
var $elm$core$Array$shiftStep = $elm$core$Basics$ceiling(
	A2($elm$core$Basics$logBase, 2, $elm$core$Array$branchFactor));
var $elm$core$Array$empty = A4($elm$core$Array$Array_elm_builtin, 0, $elm$core$Array$shiftStep, $elm$core$Elm$JsArray$empty, $elm$core$Elm$JsArray$empty);
var $elm$core$Elm$JsArray$initialize = _JsArray_initialize;
var $elm$core$Array$Leaf = function (a) {
	return {$: 1, a: a};
};
var $elm$core$Basics$apL = F2(
	function (f, x) {
		return f(x);
	});
var $elm$core$Basics$apR = F2(
	function (x, f) {
		return f(x);
	});
var $elm$core$Basics$eq = _Utils_equal;
var $elm$core$Basics$floor = _Basics_floor;
var $elm$core$Elm$JsArray$length = _JsArray_length;
var $elm$core$Basics$gt = _Utils_gt;
var $elm$core$Basics$max = F2(
	function (x, y) {
		return (_Utils_cmp(x, y) > 0) ? x : y;
	});
var $elm$core$Basics$mul = _Basics_mul;
var $elm$core$Array$SubTree = function (a) {
	return {$: 0, a: a};
};
var $elm$core$Elm$JsArray$initializeFromList = _JsArray_initializeFromList;
var $elm$core$Array$compressNodes = F2(
	function (nodes, acc) {
		compressNodes:
		while (true) {
			var _v0 = A2($elm$core$Elm$JsArray$initializeFromList, $elm$core$Array$branchFactor, nodes);
			var node = _v0.a;
			var remainingNodes = _v0.b;
			var newAcc = A2(
				$elm$core$List$cons,
				$elm$core$Array$SubTree(node),
				acc);
			if (!remainingNodes.b) {
				return $elm$core$List$reverse(newAcc);
			} else {
				var $temp$nodes = remainingNodes,
					$temp$acc = newAcc;
				nodes = $temp$nodes;
				acc = $temp$acc;
				continue compressNodes;
			}
		}
	});
var $elm$core$Tuple$first = function (_v0) {
	var x = _v0.a;
	return x;
};
var $elm$core$Array$treeFromBuilder = F2(
	function (nodeList, nodeListSize) {
		treeFromBuilder:
		while (true) {
			var newNodeSize = $elm$core$Basics$ceiling(nodeListSize / $elm$core$Array$branchFactor);
			if (newNodeSize === 1) {
				return A2($elm$core$Elm$JsArray$initializeFromList, $elm$core$Array$branchFactor, nodeList).a;
			} else {
				var $temp$nodeList = A2($elm$core$Array$compressNodes, nodeList, _List_Nil),
					$temp$nodeListSize = newNodeSize;
				nodeList = $temp$nodeList;
				nodeListSize = $temp$nodeListSize;
				continue treeFromBuilder;
			}
		}
	});
var $elm$core$Array$builderToArray = F2(
	function (reverseNodeList, builder) {
		if (!builder.f) {
			return A4(
				$elm$core$Array$Array_elm_builtin,
				$elm$core$Elm$JsArray$length(builder.i),
				$elm$core$Array$shiftStep,
				$elm$core$Elm$JsArray$empty,
				builder.i);
		} else {
			var treeLen = builder.f * $elm$core$Array$branchFactor;
			var depth = $elm$core$Basics$floor(
				A2($elm$core$Basics$logBase, $elm$core$Array$branchFactor, treeLen - 1));
			var correctNodeList = reverseNodeList ? $elm$core$List$reverse(builder.j) : builder.j;
			var tree = A2($elm$core$Array$treeFromBuilder, correctNodeList, builder.f);
			return A4(
				$elm$core$Array$Array_elm_builtin,
				$elm$core$Elm$JsArray$length(builder.i) + treeLen,
				A2($elm$core$Basics$max, 5, depth * $elm$core$Array$shiftStep),
				tree,
				builder.i);
		}
	});
var $elm$core$Basics$idiv = _Basics_idiv;
var $elm$core$Basics$lt = _Utils_lt;
var $elm$core$Array$initializeHelp = F5(
	function (fn, fromIndex, len, nodeList, tail) {
		initializeHelp:
		while (true) {
			if (fromIndex < 0) {
				return A2(
					$elm$core$Array$builderToArray,
					false,
					{j: nodeList, f: (len / $elm$core$Array$branchFactor) | 0, i: tail});
			} else {
				var leaf = $elm$core$Array$Leaf(
					A3($elm$core$Elm$JsArray$initialize, $elm$core$Array$branchFactor, fromIndex, fn));
				var $temp$fn = fn,
					$temp$fromIndex = fromIndex - $elm$core$Array$branchFactor,
					$temp$len = len,
					$temp$nodeList = A2($elm$core$List$cons, leaf, nodeList),
					$temp$tail = tail;
				fn = $temp$fn;
				fromIndex = $temp$fromIndex;
				len = $temp$len;
				nodeList = $temp$nodeList;
				tail = $temp$tail;
				continue initializeHelp;
			}
		}
	});
var $elm$core$Basics$remainderBy = _Basics_remainderBy;
var $elm$core$Array$initialize = F2(
	function (len, fn) {
		if (len <= 0) {
			return $elm$core$Array$empty;
		} else {
			var tailLen = len % $elm$core$Array$branchFactor;
			var tail = A3($elm$core$Elm$JsArray$initialize, tailLen, len - tailLen, fn);
			var initialFromIndex = (len - tailLen) - $elm$core$Array$branchFactor;
			return A5($elm$core$Array$initializeHelp, fn, initialFromIndex, len, _List_Nil, tail);
		}
	});
var $elm$core$Basics$True = 0;
var $elm$core$Result$isOk = function (result) {
	if (!result.$) {
		return true;
	} else {
		return false;
	}
};
var $elm$json$Json$Decode$andThen = _Json_andThen;
var $elm$json$Json$Decode$map = _Json_map1;
var $elm$json$Json$Decode$map2 = _Json_map2;
var $elm$json$Json$Decode$succeed = _Json_succeed;
var $elm$virtual_dom$VirtualDom$toHandlerInt = function (handler) {
	switch (handler.$) {
		case 0:
			return 0;
		case 1:
			return 1;
		case 2:
			return 2;
		default:
			return 3;
	}
};
var $elm$browser$Browser$External = function (a) {
	return {$: 1, a: a};
};
var $elm$browser$Browser$Internal = function (a) {
	return {$: 0, a: a};
};
var $elm$core$Basics$identity = function (x) {
	return x;
};
var $elm$browser$Browser$Dom$NotFound = $elm$core$Basics$identity;
var $elm$url$Url$Http = 0;
var $elm$url$Url$Https = 1;
var $elm$url$Url$Url = F6(
	function (protocol, host, port_, path, query, fragment) {
		return {ca: fragment, dI: host, cs: path, eh: port_, ei: protocol, cw: query};
	});
var $elm$core$String$contains = _String_contains;
var $elm$core$String$length = _String_length;
var $elm$core$String$slice = _String_slice;
var $elm$core$String$dropLeft = F2(
	function (n, string) {
		return (n < 1) ? string : A3(
			$elm$core$String$slice,
			n,
			$elm$core$String$length(string),
			string);
	});
var $elm$core$String$indexes = _String_indexes;
var $elm$core$String$isEmpty = function (string) {
	return string === '';
};
var $elm$core$String$left = F2(
	function (n, string) {
		return (n < 1) ? '' : A3($elm$core$String$slice, 0, n, string);
	});
var $elm$core$String$toInt = _String_toInt;
var $elm$url$Url$chompBeforePath = F5(
	function (protocol, path, params, frag, str) {
		if ($elm$core$String$isEmpty(str) || A2($elm$core$String$contains, '@', str)) {
			return $elm$core$Maybe$Nothing;
		} else {
			var _v0 = A2($elm$core$String$indexes, ':', str);
			if (!_v0.b) {
				return $elm$core$Maybe$Just(
					A6($elm$url$Url$Url, protocol, str, $elm$core$Maybe$Nothing, path, params, frag));
			} else {
				if (!_v0.b.b) {
					var i = _v0.a;
					var _v1 = $elm$core$String$toInt(
						A2($elm$core$String$dropLeft, i + 1, str));
					if (_v1.$ === 1) {
						return $elm$core$Maybe$Nothing;
					} else {
						var port_ = _v1;
						return $elm$core$Maybe$Just(
							A6(
								$elm$url$Url$Url,
								protocol,
								A2($elm$core$String$left, i, str),
								port_,
								path,
								params,
								frag));
					}
				} else {
					return $elm$core$Maybe$Nothing;
				}
			}
		}
	});
var $elm$url$Url$chompBeforeQuery = F4(
	function (protocol, params, frag, str) {
		if ($elm$core$String$isEmpty(str)) {
			return $elm$core$Maybe$Nothing;
		} else {
			var _v0 = A2($elm$core$String$indexes, '/', str);
			if (!_v0.b) {
				return A5($elm$url$Url$chompBeforePath, protocol, '/', params, frag, str);
			} else {
				var i = _v0.a;
				return A5(
					$elm$url$Url$chompBeforePath,
					protocol,
					A2($elm$core$String$dropLeft, i, str),
					params,
					frag,
					A2($elm$core$String$left, i, str));
			}
		}
	});
var $elm$url$Url$chompBeforeFragment = F3(
	function (protocol, frag, str) {
		if ($elm$core$String$isEmpty(str)) {
			return $elm$core$Maybe$Nothing;
		} else {
			var _v0 = A2($elm$core$String$indexes, '?', str);
			if (!_v0.b) {
				return A4($elm$url$Url$chompBeforeQuery, protocol, $elm$core$Maybe$Nothing, frag, str);
			} else {
				var i = _v0.a;
				return A4(
					$elm$url$Url$chompBeforeQuery,
					protocol,
					$elm$core$Maybe$Just(
						A2($elm$core$String$dropLeft, i + 1, str)),
					frag,
					A2($elm$core$String$left, i, str));
			}
		}
	});
var $elm$url$Url$chompAfterProtocol = F2(
	function (protocol, str) {
		if ($elm$core$String$isEmpty(str)) {
			return $elm$core$Maybe$Nothing;
		} else {
			var _v0 = A2($elm$core$String$indexes, '#', str);
			if (!_v0.b) {
				return A3($elm$url$Url$chompBeforeFragment, protocol, $elm$core$Maybe$Nothing, str);
			} else {
				var i = _v0.a;
				return A3(
					$elm$url$Url$chompBeforeFragment,
					protocol,
					$elm$core$Maybe$Just(
						A2($elm$core$String$dropLeft, i + 1, str)),
					A2($elm$core$String$left, i, str));
			}
		}
	});
var $elm$core$String$startsWith = _String_startsWith;
var $elm$url$Url$fromString = function (str) {
	return A2($elm$core$String$startsWith, 'http://', str) ? A2(
		$elm$url$Url$chompAfterProtocol,
		0,
		A2($elm$core$String$dropLeft, 7, str)) : (A2($elm$core$String$startsWith, 'https://', str) ? A2(
		$elm$url$Url$chompAfterProtocol,
		1,
		A2($elm$core$String$dropLeft, 8, str)) : $elm$core$Maybe$Nothing);
};
var $elm$core$Basics$never = function (_v0) {
	never:
	while (true) {
		var nvr = _v0;
		var $temp$_v0 = nvr;
		_v0 = $temp$_v0;
		continue never;
	}
};
var $elm$core$Task$Perform = $elm$core$Basics$identity;
var $elm$core$Task$succeed = _Scheduler_succeed;
var $elm$core$Task$init = $elm$core$Task$succeed(0);
var $elm$core$List$foldrHelper = F4(
	function (fn, acc, ctr, ls) {
		if (!ls.b) {
			return acc;
		} else {
			var a = ls.a;
			var r1 = ls.b;
			if (!r1.b) {
				return A2(fn, a, acc);
			} else {
				var b = r1.a;
				var r2 = r1.b;
				if (!r2.b) {
					return A2(
						fn,
						a,
						A2(fn, b, acc));
				} else {
					var c = r2.a;
					var r3 = r2.b;
					if (!r3.b) {
						return A2(
							fn,
							a,
							A2(
								fn,
								b,
								A2(fn, c, acc)));
					} else {
						var d = r3.a;
						var r4 = r3.b;
						var res = (ctr > 500) ? A3(
							$elm$core$List$foldl,
							fn,
							acc,
							$elm$core$List$reverse(r4)) : A4($elm$core$List$foldrHelper, fn, acc, ctr + 1, r4);
						return A2(
							fn,
							a,
							A2(
								fn,
								b,
								A2(
									fn,
									c,
									A2(fn, d, res))));
					}
				}
			}
		}
	});
var $elm$core$List$foldr = F3(
	function (fn, acc, ls) {
		return A4($elm$core$List$foldrHelper, fn, acc, 0, ls);
	});
var $elm$core$List$map = F2(
	function (f, xs) {
		return A3(
			$elm$core$List$foldr,
			F2(
				function (x, acc) {
					return A2(
						$elm$core$List$cons,
						f(x),
						acc);
				}),
			_List_Nil,
			xs);
	});
var $elm$core$Task$andThen = _Scheduler_andThen;
var $elm$core$Task$map = F2(
	function (func, taskA) {
		return A2(
			$elm$core$Task$andThen,
			function (a) {
				return $elm$core$Task$succeed(
					func(a));
			},
			taskA);
	});
var $elm$core$Task$map2 = F3(
	function (func, taskA, taskB) {
		return A2(
			$elm$core$Task$andThen,
			function (a) {
				return A2(
					$elm$core$Task$andThen,
					function (b) {
						return $elm$core$Task$succeed(
							A2(func, a, b));
					},
					taskB);
			},
			taskA);
	});
var $elm$core$Task$sequence = function (tasks) {
	return A3(
		$elm$core$List$foldr,
		$elm$core$Task$map2($elm$core$List$cons),
		$elm$core$Task$succeed(_List_Nil),
		tasks);
};
var $elm$core$Platform$sendToApp = _Platform_sendToApp;
var $elm$core$Task$spawnCmd = F2(
	function (router, _v0) {
		var task = _v0;
		return _Scheduler_spawn(
			A2(
				$elm$core$Task$andThen,
				$elm$core$Platform$sendToApp(router),
				task));
	});
var $elm$core$Task$onEffects = F3(
	function (router, commands, state) {
		return A2(
			$elm$core$Task$map,
			function (_v0) {
				return 0;
			},
			$elm$core$Task$sequence(
				A2(
					$elm$core$List$map,
					$elm$core$Task$spawnCmd(router),
					commands)));
	});
var $elm$core$Task$onSelfMsg = F3(
	function (_v0, _v1, _v2) {
		return $elm$core$Task$succeed(0);
	});
var $elm$core$Task$cmdMap = F2(
	function (tagger, _v0) {
		var task = _v0;
		return A2($elm$core$Task$map, tagger, task);
	});
_Platform_effectManagers['Task'] = _Platform_createManager($elm$core$Task$init, $elm$core$Task$onEffects, $elm$core$Task$onSelfMsg, $elm$core$Task$cmdMap);
var $elm$core$Task$command = _Platform_leaf('Task');
var $elm$core$Task$perform = F2(
	function (toMessage, task) {
		return $elm$core$Task$command(
			A2($elm$core$Task$map, toMessage, task));
	});
var $elm$browser$Browser$application = _Browser_application;
var $elm$json$Json$Decode$field = _Json_decodeField;
var $author$project$Main$GotMe = function (a) {
	return {$: 4, a: a};
};
var $author$project$Main$GotZone = function (a) {
	return {$: 3, a: a};
};
var $elm$core$Platform$Cmd$batch = _Platform_batch;
var $elm$core$Dict$RBEmpty_elm_builtin = {$: -2};
var $elm$core$Dict$empty = $elm$core$Dict$RBEmpty_elm_builtin;
var $author$project$Route$NotFound = {$: 6};
var $elm$url$Url$Parser$State = F5(
	function (visited, unvisited, params, frag, value) {
		return {am: frag, ax: params, ad: unvisited, eO: value, aE: visited};
	});
var $elm$url$Url$Parser$getFirstMatch = function (states) {
	getFirstMatch:
	while (true) {
		if (!states.b) {
			return $elm$core$Maybe$Nothing;
		} else {
			var state = states.a;
			var rest = states.b;
			var _v1 = state.ad;
			if (!_v1.b) {
				return $elm$core$Maybe$Just(state.eO);
			} else {
				if ((_v1.a === '') && (!_v1.b.b)) {
					return $elm$core$Maybe$Just(state.eO);
				} else {
					var $temp$states = rest;
					states = $temp$states;
					continue getFirstMatch;
				}
			}
		}
	}
};
var $elm$url$Url$Parser$removeFinalEmpty = function (segments) {
	if (!segments.b) {
		return _List_Nil;
	} else {
		if ((segments.a === '') && (!segments.b.b)) {
			return _List_Nil;
		} else {
			var segment = segments.a;
			var rest = segments.b;
			return A2(
				$elm$core$List$cons,
				segment,
				$elm$url$Url$Parser$removeFinalEmpty(rest));
		}
	}
};
var $elm$url$Url$Parser$preparePath = function (path) {
	var _v0 = A2($elm$core$String$split, '/', path);
	if (_v0.b && (_v0.a === '')) {
		var segments = _v0.b;
		return $elm$url$Url$Parser$removeFinalEmpty(segments);
	} else {
		var segments = _v0;
		return $elm$url$Url$Parser$removeFinalEmpty(segments);
	}
};
var $elm$url$Url$Parser$addToParametersHelp = F2(
	function (value, maybeList) {
		if (maybeList.$ === 1) {
			return $elm$core$Maybe$Just(
				_List_fromArray(
					[value]));
		} else {
			var list = maybeList.a;
			return $elm$core$Maybe$Just(
				A2($elm$core$List$cons, value, list));
		}
	});
var $elm$url$Url$percentDecode = _Url_percentDecode;
var $elm$core$Basics$compare = _Utils_compare;
var $elm$core$Dict$get = F2(
	function (targetKey, dict) {
		get:
		while (true) {
			if (dict.$ === -2) {
				return $elm$core$Maybe$Nothing;
			} else {
				var key = dict.b;
				var value = dict.c;
				var left = dict.d;
				var right = dict.e;
				var _v1 = A2($elm$core$Basics$compare, targetKey, key);
				switch (_v1) {
					case 0:
						var $temp$targetKey = targetKey,
							$temp$dict = left;
						targetKey = $temp$targetKey;
						dict = $temp$dict;
						continue get;
					case 1:
						return $elm$core$Maybe$Just(value);
					default:
						var $temp$targetKey = targetKey,
							$temp$dict = right;
						targetKey = $temp$targetKey;
						dict = $temp$dict;
						continue get;
				}
			}
		}
	});
var $elm$core$Dict$Black = 1;
var $elm$core$Dict$RBNode_elm_builtin = F5(
	function (a, b, c, d, e) {
		return {$: -1, a: a, b: b, c: c, d: d, e: e};
	});
var $elm$core$Dict$Red = 0;
var $elm$core$Dict$balance = F5(
	function (color, key, value, left, right) {
		if ((right.$ === -1) && (!right.a)) {
			var _v1 = right.a;
			var rK = right.b;
			var rV = right.c;
			var rLeft = right.d;
			var rRight = right.e;
			if ((left.$ === -1) && (!left.a)) {
				var _v3 = left.a;
				var lK = left.b;
				var lV = left.c;
				var lLeft = left.d;
				var lRight = left.e;
				return A5(
					$elm$core$Dict$RBNode_elm_builtin,
					0,
					key,
					value,
					A5($elm$core$Dict$RBNode_elm_builtin, 1, lK, lV, lLeft, lRight),
					A5($elm$core$Dict$RBNode_elm_builtin, 1, rK, rV, rLeft, rRight));
			} else {
				return A5(
					$elm$core$Dict$RBNode_elm_builtin,
					color,
					rK,
					rV,
					A5($elm$core$Dict$RBNode_elm_builtin, 0, key, value, left, rLeft),
					rRight);
			}
		} else {
			if ((((left.$ === -1) && (!left.a)) && (left.d.$ === -1)) && (!left.d.a)) {
				var _v5 = left.a;
				var lK = left.b;
				var lV = left.c;
				var _v6 = left.d;
				var _v7 = _v6.a;
				var llK = _v6.b;
				var llV = _v6.c;
				var llLeft = _v6.d;
				var llRight = _v6.e;
				var lRight = left.e;
				return A5(
					$elm$core$Dict$RBNode_elm_builtin,
					0,
					lK,
					lV,
					A5($elm$core$Dict$RBNode_elm_builtin, 1, llK, llV, llLeft, llRight),
					A5($elm$core$Dict$RBNode_elm_builtin, 1, key, value, lRight, right));
			} else {
				return A5($elm$core$Dict$RBNode_elm_builtin, color, key, value, left, right);
			}
		}
	});
var $elm$core$Dict$insertHelp = F3(
	function (key, value, dict) {
		if (dict.$ === -2) {
			return A5($elm$core$Dict$RBNode_elm_builtin, 0, key, value, $elm$core$Dict$RBEmpty_elm_builtin, $elm$core$Dict$RBEmpty_elm_builtin);
		} else {
			var nColor = dict.a;
			var nKey = dict.b;
			var nValue = dict.c;
			var nLeft = dict.d;
			var nRight = dict.e;
			var _v1 = A2($elm$core$Basics$compare, key, nKey);
			switch (_v1) {
				case 0:
					return A5(
						$elm$core$Dict$balance,
						nColor,
						nKey,
						nValue,
						A3($elm$core$Dict$insertHelp, key, value, nLeft),
						nRight);
				case 1:
					return A5($elm$core$Dict$RBNode_elm_builtin, nColor, nKey, value, nLeft, nRight);
				default:
					return A5(
						$elm$core$Dict$balance,
						nColor,
						nKey,
						nValue,
						nLeft,
						A3($elm$core$Dict$insertHelp, key, value, nRight));
			}
		}
	});
var $elm$core$Dict$insert = F3(
	function (key, value, dict) {
		var _v0 = A3($elm$core$Dict$insertHelp, key, value, dict);
		if ((_v0.$ === -1) && (!_v0.a)) {
			var _v1 = _v0.a;
			var k = _v0.b;
			var v = _v0.c;
			var l = _v0.d;
			var r = _v0.e;
			return A5($elm$core$Dict$RBNode_elm_builtin, 1, k, v, l, r);
		} else {
			var x = _v0;
			return x;
		}
	});
var $elm$core$Dict$getMin = function (dict) {
	getMin:
	while (true) {
		if ((dict.$ === -1) && (dict.d.$ === -1)) {
			var left = dict.d;
			var $temp$dict = left;
			dict = $temp$dict;
			continue getMin;
		} else {
			return dict;
		}
	}
};
var $elm$core$Dict$moveRedLeft = function (dict) {
	if (((dict.$ === -1) && (dict.d.$ === -1)) && (dict.e.$ === -1)) {
		if ((dict.e.d.$ === -1) && (!dict.e.d.a)) {
			var clr = dict.a;
			var k = dict.b;
			var v = dict.c;
			var _v1 = dict.d;
			var lClr = _v1.a;
			var lK = _v1.b;
			var lV = _v1.c;
			var lLeft = _v1.d;
			var lRight = _v1.e;
			var _v2 = dict.e;
			var rClr = _v2.a;
			var rK = _v2.b;
			var rV = _v2.c;
			var rLeft = _v2.d;
			var _v3 = rLeft.a;
			var rlK = rLeft.b;
			var rlV = rLeft.c;
			var rlL = rLeft.d;
			var rlR = rLeft.e;
			var rRight = _v2.e;
			return A5(
				$elm$core$Dict$RBNode_elm_builtin,
				0,
				rlK,
				rlV,
				A5(
					$elm$core$Dict$RBNode_elm_builtin,
					1,
					k,
					v,
					A5($elm$core$Dict$RBNode_elm_builtin, 0, lK, lV, lLeft, lRight),
					rlL),
				A5($elm$core$Dict$RBNode_elm_builtin, 1, rK, rV, rlR, rRight));
		} else {
			var clr = dict.a;
			var k = dict.b;
			var v = dict.c;
			var _v4 = dict.d;
			var lClr = _v4.a;
			var lK = _v4.b;
			var lV = _v4.c;
			var lLeft = _v4.d;
			var lRight = _v4.e;
			var _v5 = dict.e;
			var rClr = _v5.a;
			var rK = _v5.b;
			var rV = _v5.c;
			var rLeft = _v5.d;
			var rRight = _v5.e;
			if (clr === 1) {
				return A5(
					$elm$core$Dict$RBNode_elm_builtin,
					1,
					k,
					v,
					A5($elm$core$Dict$RBNode_elm_builtin, 0, lK, lV, lLeft, lRight),
					A5($elm$core$Dict$RBNode_elm_builtin, 0, rK, rV, rLeft, rRight));
			} else {
				return A5(
					$elm$core$Dict$RBNode_elm_builtin,
					1,
					k,
					v,
					A5($elm$core$Dict$RBNode_elm_builtin, 0, lK, lV, lLeft, lRight),
					A5($elm$core$Dict$RBNode_elm_builtin, 0, rK, rV, rLeft, rRight));
			}
		}
	} else {
		return dict;
	}
};
var $elm$core$Dict$moveRedRight = function (dict) {
	if (((dict.$ === -1) && (dict.d.$ === -1)) && (dict.e.$ === -1)) {
		if ((dict.d.d.$ === -1) && (!dict.d.d.a)) {
			var clr = dict.a;
			var k = dict.b;
			var v = dict.c;
			var _v1 = dict.d;
			var lClr = _v1.a;
			var lK = _v1.b;
			var lV = _v1.c;
			var _v2 = _v1.d;
			var _v3 = _v2.a;
			var llK = _v2.b;
			var llV = _v2.c;
			var llLeft = _v2.d;
			var llRight = _v2.e;
			var lRight = _v1.e;
			var _v4 = dict.e;
			var rClr = _v4.a;
			var rK = _v4.b;
			var rV = _v4.c;
			var rLeft = _v4.d;
			var rRight = _v4.e;
			return A5(
				$elm$core$Dict$RBNode_elm_builtin,
				0,
				lK,
				lV,
				A5($elm$core$Dict$RBNode_elm_builtin, 1, llK, llV, llLeft, llRight),
				A5(
					$elm$core$Dict$RBNode_elm_builtin,
					1,
					k,
					v,
					lRight,
					A5($elm$core$Dict$RBNode_elm_builtin, 0, rK, rV, rLeft, rRight)));
		} else {
			var clr = dict.a;
			var k = dict.b;
			var v = dict.c;
			var _v5 = dict.d;
			var lClr = _v5.a;
			var lK = _v5.b;
			var lV = _v5.c;
			var lLeft = _v5.d;
			var lRight = _v5.e;
			var _v6 = dict.e;
			var rClr = _v6.a;
			var rK = _v6.b;
			var rV = _v6.c;
			var rLeft = _v6.d;
			var rRight = _v6.e;
			if (clr === 1) {
				return A5(
					$elm$core$Dict$RBNode_elm_builtin,
					1,
					k,
					v,
					A5($elm$core$Dict$RBNode_elm_builtin, 0, lK, lV, lLeft, lRight),
					A5($elm$core$Dict$RBNode_elm_builtin, 0, rK, rV, rLeft, rRight));
			} else {
				return A5(
					$elm$core$Dict$RBNode_elm_builtin,
					1,
					k,
					v,
					A5($elm$core$Dict$RBNode_elm_builtin, 0, lK, lV, lLeft, lRight),
					A5($elm$core$Dict$RBNode_elm_builtin, 0, rK, rV, rLeft, rRight));
			}
		}
	} else {
		return dict;
	}
};
var $elm$core$Dict$removeHelpPrepEQGT = F7(
	function (targetKey, dict, color, key, value, left, right) {
		if ((left.$ === -1) && (!left.a)) {
			var _v1 = left.a;
			var lK = left.b;
			var lV = left.c;
			var lLeft = left.d;
			var lRight = left.e;
			return A5(
				$elm$core$Dict$RBNode_elm_builtin,
				color,
				lK,
				lV,
				lLeft,
				A5($elm$core$Dict$RBNode_elm_builtin, 0, key, value, lRight, right));
		} else {
			_v2$2:
			while (true) {
				if ((right.$ === -1) && (right.a === 1)) {
					if (right.d.$ === -1) {
						if (right.d.a === 1) {
							var _v3 = right.a;
							var _v4 = right.d;
							var _v5 = _v4.a;
							return $elm$core$Dict$moveRedRight(dict);
						} else {
							break _v2$2;
						}
					} else {
						var _v6 = right.a;
						var _v7 = right.d;
						return $elm$core$Dict$moveRedRight(dict);
					}
				} else {
					break _v2$2;
				}
			}
			return dict;
		}
	});
var $elm$core$Dict$removeMin = function (dict) {
	if ((dict.$ === -1) && (dict.d.$ === -1)) {
		var color = dict.a;
		var key = dict.b;
		var value = dict.c;
		var left = dict.d;
		var lColor = left.a;
		var lLeft = left.d;
		var right = dict.e;
		if (lColor === 1) {
			if ((lLeft.$ === -1) && (!lLeft.a)) {
				var _v3 = lLeft.a;
				return A5(
					$elm$core$Dict$RBNode_elm_builtin,
					color,
					key,
					value,
					$elm$core$Dict$removeMin(left),
					right);
			} else {
				var _v4 = $elm$core$Dict$moveRedLeft(dict);
				if (_v4.$ === -1) {
					var nColor = _v4.a;
					var nKey = _v4.b;
					var nValue = _v4.c;
					var nLeft = _v4.d;
					var nRight = _v4.e;
					return A5(
						$elm$core$Dict$balance,
						nColor,
						nKey,
						nValue,
						$elm$core$Dict$removeMin(nLeft),
						nRight);
				} else {
					return $elm$core$Dict$RBEmpty_elm_builtin;
				}
			}
		} else {
			return A5(
				$elm$core$Dict$RBNode_elm_builtin,
				color,
				key,
				value,
				$elm$core$Dict$removeMin(left),
				right);
		}
	} else {
		return $elm$core$Dict$RBEmpty_elm_builtin;
	}
};
var $elm$core$Dict$removeHelp = F2(
	function (targetKey, dict) {
		if (dict.$ === -2) {
			return $elm$core$Dict$RBEmpty_elm_builtin;
		} else {
			var color = dict.a;
			var key = dict.b;
			var value = dict.c;
			var left = dict.d;
			var right = dict.e;
			if (_Utils_cmp(targetKey, key) < 0) {
				if ((left.$ === -1) && (left.a === 1)) {
					var _v4 = left.a;
					var lLeft = left.d;
					if ((lLeft.$ === -1) && (!lLeft.a)) {
						var _v6 = lLeft.a;
						return A5(
							$elm$core$Dict$RBNode_elm_builtin,
							color,
							key,
							value,
							A2($elm$core$Dict$removeHelp, targetKey, left),
							right);
					} else {
						var _v7 = $elm$core$Dict$moveRedLeft(dict);
						if (_v7.$ === -1) {
							var nColor = _v7.a;
							var nKey = _v7.b;
							var nValue = _v7.c;
							var nLeft = _v7.d;
							var nRight = _v7.e;
							return A5(
								$elm$core$Dict$balance,
								nColor,
								nKey,
								nValue,
								A2($elm$core$Dict$removeHelp, targetKey, nLeft),
								nRight);
						} else {
							return $elm$core$Dict$RBEmpty_elm_builtin;
						}
					}
				} else {
					return A5(
						$elm$core$Dict$RBNode_elm_builtin,
						color,
						key,
						value,
						A2($elm$core$Dict$removeHelp, targetKey, left),
						right);
				}
			} else {
				return A2(
					$elm$core$Dict$removeHelpEQGT,
					targetKey,
					A7($elm$core$Dict$removeHelpPrepEQGT, targetKey, dict, color, key, value, left, right));
			}
		}
	});
var $elm$core$Dict$removeHelpEQGT = F2(
	function (targetKey, dict) {
		if (dict.$ === -1) {
			var color = dict.a;
			var key = dict.b;
			var value = dict.c;
			var left = dict.d;
			var right = dict.e;
			if (_Utils_eq(targetKey, key)) {
				var _v1 = $elm$core$Dict$getMin(right);
				if (_v1.$ === -1) {
					var minKey = _v1.b;
					var minValue = _v1.c;
					return A5(
						$elm$core$Dict$balance,
						color,
						minKey,
						minValue,
						left,
						$elm$core$Dict$removeMin(right));
				} else {
					return $elm$core$Dict$RBEmpty_elm_builtin;
				}
			} else {
				return A5(
					$elm$core$Dict$balance,
					color,
					key,
					value,
					left,
					A2($elm$core$Dict$removeHelp, targetKey, right));
			}
		} else {
			return $elm$core$Dict$RBEmpty_elm_builtin;
		}
	});
var $elm$core$Dict$remove = F2(
	function (key, dict) {
		var _v0 = A2($elm$core$Dict$removeHelp, key, dict);
		if ((_v0.$ === -1) && (!_v0.a)) {
			var _v1 = _v0.a;
			var k = _v0.b;
			var v = _v0.c;
			var l = _v0.d;
			var r = _v0.e;
			return A5($elm$core$Dict$RBNode_elm_builtin, 1, k, v, l, r);
		} else {
			var x = _v0;
			return x;
		}
	});
var $elm$core$Dict$update = F3(
	function (targetKey, alter, dictionary) {
		var _v0 = alter(
			A2($elm$core$Dict$get, targetKey, dictionary));
		if (!_v0.$) {
			var value = _v0.a;
			return A3($elm$core$Dict$insert, targetKey, value, dictionary);
		} else {
			return A2($elm$core$Dict$remove, targetKey, dictionary);
		}
	});
var $elm$url$Url$Parser$addParam = F2(
	function (segment, dict) {
		var _v0 = A2($elm$core$String$split, '=', segment);
		if ((_v0.b && _v0.b.b) && (!_v0.b.b.b)) {
			var rawKey = _v0.a;
			var _v1 = _v0.b;
			var rawValue = _v1.a;
			var _v2 = $elm$url$Url$percentDecode(rawKey);
			if (_v2.$ === 1) {
				return dict;
			} else {
				var key = _v2.a;
				var _v3 = $elm$url$Url$percentDecode(rawValue);
				if (_v3.$ === 1) {
					return dict;
				} else {
					var value = _v3.a;
					return A3(
						$elm$core$Dict$update,
						key,
						$elm$url$Url$Parser$addToParametersHelp(value),
						dict);
				}
			}
		} else {
			return dict;
		}
	});
var $elm$url$Url$Parser$prepareQuery = function (maybeQuery) {
	if (maybeQuery.$ === 1) {
		return $elm$core$Dict$empty;
	} else {
		var qry = maybeQuery.a;
		return A3(
			$elm$core$List$foldr,
			$elm$url$Url$Parser$addParam,
			$elm$core$Dict$empty,
			A2($elm$core$String$split, '&', qry));
	}
};
var $elm$url$Url$Parser$parse = F2(
	function (_v0, url) {
		var parser = _v0;
		return $elm$url$Url$Parser$getFirstMatch(
			parser(
				A5(
					$elm$url$Url$Parser$State,
					_List_Nil,
					$elm$url$Url$Parser$preparePath(url.cs),
					$elm$url$Url$Parser$prepareQuery(url.cw),
					url.ca,
					$elm$core$Basics$identity)));
	});
var $author$project$Route$App = F2(
	function (a, b) {
		return {$: 1, a: a, b: b};
	});
var $author$project$Route$BackupsPage = {$: 3};
var $author$project$Route$Dashboard = {$: 0};
var $author$project$Route$Deploy = F2(
	function (a, b) {
		return {$: 2, a: a, b: b};
	});
var $author$project$Route$Health = {$: 4};
var $author$project$Route$SettingsPage = {$: 5};
var $author$project$Route$Overview = 0;
var $elm$core$List$filter = F2(
	function (isGood, list) {
		return A3(
			$elm$core$List$foldr,
			F2(
				function (x, xs) {
					return isGood(x) ? A2($elm$core$List$cons, x, xs) : xs;
				}),
			_List_Nil,
			list);
	});
var $elm$core$List$head = function (list) {
	if (list.b) {
		var x = list.a;
		var xs = list.b;
		return $elm$core$Maybe$Just(x);
	} else {
		return $elm$core$Maybe$Nothing;
	}
};
var $elm$core$Maybe$map = F2(
	function (f, maybe) {
		if (!maybe.$) {
			var value = maybe.a;
			return $elm$core$Maybe$Just(
				f(value));
		} else {
			return $elm$core$Maybe$Nothing;
		}
	});
var $author$project$Route$Backups = 3;
var $author$project$Route$Deploys = 1;
var $author$project$Route$Logs = 2;
var $author$project$Route$Settings = 4;
var $author$project$Route$tabs = _List_fromArray(
	[
		_Utils_Tuple3(0, 'overview', 'Overview'),
		_Utils_Tuple3(1, 'deploys', 'Deploys'),
		_Utils_Tuple3(2, 'logs', 'Logs'),
		_Utils_Tuple3(3, 'backups', 'Backups'),
		_Utils_Tuple3(4, 'settings', 'Settings')
	]);
var $elm$core$Maybe$withDefault = F2(
	function (_default, maybe) {
		if (!maybe.$) {
			var value = maybe.a;
			return value;
		} else {
			return _default;
		}
	});
var $author$project$Route$appTabFromString = function (s) {
	return A2(
		$elm$core$Maybe$withDefault,
		0,
		A2(
			$elm$core$Maybe$map,
			function (_v1) {
				var t = _v1.a;
				return t;
			},
			$elm$core$List$head(
				A2(
					$elm$core$List$filter,
					function (_v0) {
						var slug = _v0.b;
						return _Utils_eq(
							$elm$core$Maybe$Just(slug),
							s);
					},
					$author$project$Route$tabs))));
};
var $elm$url$Url$Parser$Parser = $elm$core$Basics$identity;
var $elm$url$Url$Parser$mapState = F2(
	function (func, _v0) {
		var visited = _v0.aE;
		var unvisited = _v0.ad;
		var params = _v0.ax;
		var frag = _v0.am;
		var value = _v0.eO;
		return A5(
			$elm$url$Url$Parser$State,
			visited,
			unvisited,
			params,
			frag,
			func(value));
	});
var $elm$url$Url$Parser$map = F2(
	function (subValue, _v0) {
		var parseArg = _v0;
		return function (_v1) {
			var visited = _v1.aE;
			var unvisited = _v1.ad;
			var params = _v1.ax;
			var frag = _v1.am;
			var value = _v1.eO;
			return A2(
				$elm$core$List$map,
				$elm$url$Url$Parser$mapState(value),
				parseArg(
					A5($elm$url$Url$Parser$State, visited, unvisited, params, frag, subValue)));
		};
	});
var $elm$core$List$append = F2(
	function (xs, ys) {
		if (!ys.b) {
			return xs;
		} else {
			return A3($elm$core$List$foldr, $elm$core$List$cons, ys, xs);
		}
	});
var $elm$core$List$concat = function (lists) {
	return A3($elm$core$List$foldr, $elm$core$List$append, _List_Nil, lists);
};
var $elm$core$List$concatMap = F2(
	function (f, list) {
		return $elm$core$List$concat(
			A2($elm$core$List$map, f, list));
	});
var $elm$url$Url$Parser$oneOf = function (parsers) {
	return function (state) {
		return A2(
			$elm$core$List$concatMap,
			function (_v0) {
				var parser = _v0;
				return parser(state);
			},
			parsers);
	};
};
var $elm$url$Url$Parser$query = function (_v0) {
	var queryParser = _v0;
	return function (_v1) {
		var visited = _v1.aE;
		var unvisited = _v1.ad;
		var params = _v1.ax;
		var frag = _v1.am;
		var value = _v1.eO;
		return _List_fromArray(
			[
				A5(
				$elm$url$Url$Parser$State,
				visited,
				unvisited,
				params,
				frag,
				value(
					queryParser(params)))
			]);
	};
};
var $elm$url$Url$Parser$slash = F2(
	function (_v0, _v1) {
		var parseBefore = _v0;
		var parseAfter = _v1;
		return function (state) {
			return A2(
				$elm$core$List$concatMap,
				parseAfter,
				parseBefore(state));
		};
	});
var $elm$url$Url$Parser$questionMark = F2(
	function (parser, queryParser) {
		return A2(
			$elm$url$Url$Parser$slash,
			parser,
			$elm$url$Url$Parser$query(queryParser));
	});
var $elm$url$Url$Parser$s = function (str) {
	return function (_v0) {
		var visited = _v0.aE;
		var unvisited = _v0.ad;
		var params = _v0.ax;
		var frag = _v0.am;
		var value = _v0.eO;
		if (!unvisited.b) {
			return _List_Nil;
		} else {
			var next = unvisited.a;
			var rest = unvisited.b;
			return _Utils_eq(next, str) ? _List_fromArray(
				[
					A5(
					$elm$url$Url$Parser$State,
					A2($elm$core$List$cons, next, visited),
					rest,
					params,
					frag,
					value)
				]) : _List_Nil;
		}
	};
};
var $elm$url$Url$Parser$custom = F2(
	function (tipe, stringToSomething) {
		return function (_v0) {
			var visited = _v0.aE;
			var unvisited = _v0.ad;
			var params = _v0.ax;
			var frag = _v0.am;
			var value = _v0.eO;
			if (!unvisited.b) {
				return _List_Nil;
			} else {
				var next = unvisited.a;
				var rest = unvisited.b;
				var _v2 = stringToSomething(next);
				if (!_v2.$) {
					var nextValue = _v2.a;
					return _List_fromArray(
						[
							A5(
							$elm$url$Url$Parser$State,
							A2($elm$core$List$cons, next, visited),
							rest,
							params,
							frag,
							value(nextValue))
						]);
				} else {
					return _List_Nil;
				}
			}
		};
	});
var $elm$url$Url$Parser$string = A2($elm$url$Url$Parser$custom, 'STRING', $elm$core$Maybe$Just);
var $author$project$Route$segment = A2(
	$elm$url$Url$Parser$map,
	function (s) {
		return A2(
			$elm$core$Maybe$withDefault,
			s,
			$elm$url$Url$percentDecode(s));
	},
	$elm$url$Url$Parser$string);
var $elm$url$Url$Parser$Internal$Parser = $elm$core$Basics$identity;
var $elm$url$Url$Parser$Query$custom = F2(
	function (key, func) {
		return function (dict) {
			return func(
				A2(
					$elm$core$Maybe$withDefault,
					_List_Nil,
					A2($elm$core$Dict$get, key, dict)));
		};
	});
var $elm$url$Url$Parser$Query$string = function (key) {
	return A2(
		$elm$url$Url$Parser$Query$custom,
		key,
		function (stringList) {
			if (stringList.b && (!stringList.b.b)) {
				var str = stringList.a;
				return $elm$core$Maybe$Just(str);
			} else {
				return $elm$core$Maybe$Nothing;
			}
		});
};
var $elm$url$Url$Parser$top = function (state) {
	return _List_fromArray(
		[state]);
};
var $author$project$Route$parser = $elm$url$Url$Parser$oneOf(
	_List_fromArray(
		[
			A2($elm$url$Url$Parser$map, $author$project$Route$Dashboard, $elm$url$Url$Parser$top),
			A2(
			$elm$url$Url$Parser$map,
			F2(
				function (n, t) {
					return A2(
						$author$project$Route$App,
						n,
						$author$project$Route$appTabFromString(t));
				}),
			A2(
				$elm$url$Url$Parser$slash,
				$elm$url$Url$Parser$s('apps'),
				A2(
					$elm$url$Url$Parser$questionMark,
					$author$project$Route$segment,
					$elm$url$Url$Parser$Query$string('tab')))),
			A2(
			$elm$url$Url$Parser$map,
			$author$project$Route$Deploy,
			A2(
				$elm$url$Url$Parser$slash,
				$elm$url$Url$Parser$s('apps'),
				A2(
					$elm$url$Url$Parser$slash,
					$author$project$Route$segment,
					A2(
						$elm$url$Url$Parser$slash,
						$elm$url$Url$Parser$s('deploys'),
						$author$project$Route$segment)))),
			A2(
			$elm$url$Url$Parser$map,
			$author$project$Route$BackupsPage,
			$elm$url$Url$Parser$s('backups')),
			A2(
			$elm$url$Url$Parser$map,
			$author$project$Route$Health,
			$elm$url$Url$Parser$s('health')),
			A2(
			$elm$url$Url$Parser$map,
			$author$project$Route$SettingsPage,
			$elm$url$Url$Parser$s('settings'))
		]));
var $author$project$Route$fromUrl = function (url) {
	return A2(
		$elm$core$Maybe$withDefault,
		$author$project$Route$NotFound,
		A2($elm$url$Url$Parser$parse, $author$project$Route$parser, url));
};
var $elm$time$Time$Name = function (a) {
	return {$: 0, a: a};
};
var $elm$time$Time$Offset = function (a) {
	return {$: 1, a: a};
};
var $elm$time$Time$Zone = F2(
	function (a, b) {
		return {$: 0, a: a, b: b};
	});
var $elm$time$Time$customZone = $elm$time$Time$Zone;
var $elm$time$Time$here = _Time_here(0);
var $author$project$Api$Json = function (a) {
	return {$: 0, a: a};
};
var $elm$http$Http$BadStatus_ = F2(
	function (a, b) {
		return {$: 3, a: a, b: b};
	});
var $elm$http$Http$BadUrl_ = function (a) {
	return {$: 0, a: a};
};
var $elm$http$Http$GoodStatus_ = F2(
	function (a, b) {
		return {$: 4, a: a, b: b};
	});
var $elm$http$Http$NetworkError_ = {$: 2};
var $elm$http$Http$Receiving = function (a) {
	return {$: 1, a: a};
};
var $elm$http$Http$Sending = function (a) {
	return {$: 0, a: a};
};
var $elm$http$Http$Timeout_ = {$: 1};
var $elm$core$Maybe$isJust = function (maybe) {
	if (!maybe.$) {
		return true;
	} else {
		return false;
	}
};
var $elm$core$Platform$sendToSelf = _Platform_sendToSelf;
var $elm$http$Http$emptyBody = _Http_emptyBody;
var $author$project$Api$Failed = function (a) {
	return {$: 2, a: a};
};
var $author$project$Api$NotFound = function (a) {
	return {$: 1, a: a};
};
var $author$project$Api$Unauthorized = {$: 0};
var $elm$json$Json$Decode$decodeString = _Json_runOnString;
var $elm$core$Basics$composeR = F3(
	function (f, g, x) {
		return g(
			f(x));
	});
var $elm$http$Http$expectStringResponse = F2(
	function (toMsg, toResult) {
		return A3(
			_Http_expect,
			'',
			$elm$core$Basics$identity,
			A2($elm$core$Basics$composeR, toResult, toMsg));
	});
var $elm$core$Result$mapError = F2(
	function (f, result) {
		if (!result.$) {
			var v = result.a;
			return $elm$core$Result$Ok(v);
		} else {
			var e = result.a;
			return $elm$core$Result$Err(
				f(e));
		}
	});
var $elm$json$Json$Decode$string = _Json_decodeString;
var $elm$core$String$trim = _String_trim;
var $author$project$Api$expect = F2(
	function (toMsg, body) {
		return A2(
			$elm$http$Http$expectStringResponse,
			toMsg,
			function (response) {
				switch (response.$) {
					case 4:
						var text = response.b;
						if (!body.$) {
							var decoder = body.a;
							return A2(
								$elm$core$Result$mapError,
								function (e) {
									return $author$project$Api$Failed(
										'Unexpected reply from the server: ' + $elm$json$Json$Decode$errorToString(e));
								},
								A2($elm$json$Json$Decode$decodeString, decoder, text));
						} else {
							var f = body.a;
							return $elm$core$Result$Ok(
								f(text));
						}
					case 3:
						var meta = response.a;
						var text = response.b;
						var message = function () {
							var _v2 = A2(
								$elm$json$Json$Decode$decodeString,
								A2($elm$json$Json$Decode$field, 'error', $elm$json$Json$Decode$string),
								text);
							if (!_v2.$) {
								var m = _v2.a;
								return m;
							} else {
								return $elm$core$String$isEmpty(
									$elm$core$String$trim(text)) ? meta.ex : $elm$core$String$trim(text);
							}
						}();
						return (meta.cI === 401) ? $elm$core$Result$Err($author$project$Api$Unauthorized) : ((meta.cI === 404) ? $elm$core$Result$Err(
							$author$project$Api$NotFound(message)) : $elm$core$Result$Err(
							$author$project$Api$Failed(message)));
					case 1:
						return $elm$core$Result$Err(
							$author$project$Api$Failed('The server took too long to answer.'));
					case 2:
						return $elm$core$Result$Err(
							$author$project$Api$Failed('Can\'t reach the server. Check your connection.'));
					default:
						var u = response.a;
						return $elm$core$Result$Err(
							$author$project$Api$Failed('Bad URL: ' + u));
				}
			});
	});
var $elm$http$Http$jsonBody = function (value) {
	return A2(
		_Http_pair,
		'application/json',
		A2($elm$json$Json$Encode$encode, 0, value));
};
var $elm$http$Http$Request = function (a) {
	return {$: 1, a: a};
};
var $elm$http$Http$State = F2(
	function (reqs, subs) {
		return {cy: reqs, cL: subs};
	});
var $elm$http$Http$init = $elm$core$Task$succeed(
	A2($elm$http$Http$State, $elm$core$Dict$empty, _List_Nil));
var $elm$core$Process$kill = _Scheduler_kill;
var $elm$core$Process$spawn = _Scheduler_spawn;
var $elm$http$Http$updateReqs = F3(
	function (router, cmds, reqs) {
		updateReqs:
		while (true) {
			if (!cmds.b) {
				return $elm$core$Task$succeed(reqs);
			} else {
				var cmd = cmds.a;
				var otherCmds = cmds.b;
				if (!cmd.$) {
					var tracker = cmd.a;
					var _v2 = A2($elm$core$Dict$get, tracker, reqs);
					if (_v2.$ === 1) {
						var $temp$router = router,
							$temp$cmds = otherCmds,
							$temp$reqs = reqs;
						router = $temp$router;
						cmds = $temp$cmds;
						reqs = $temp$reqs;
						continue updateReqs;
					} else {
						var pid = _v2.a;
						return A2(
							$elm$core$Task$andThen,
							function (_v3) {
								return A3(
									$elm$http$Http$updateReqs,
									router,
									otherCmds,
									A2($elm$core$Dict$remove, tracker, reqs));
							},
							$elm$core$Process$kill(pid));
					}
				} else {
					var req = cmd.a;
					return A2(
						$elm$core$Task$andThen,
						function (pid) {
							var _v4 = req.eG;
							if (_v4.$ === 1) {
								return A3($elm$http$Http$updateReqs, router, otherCmds, reqs);
							} else {
								var tracker = _v4.a;
								return A3(
									$elm$http$Http$updateReqs,
									router,
									otherCmds,
									A3($elm$core$Dict$insert, tracker, pid, reqs));
							}
						},
						$elm$core$Process$spawn(
							A3(
								_Http_toTask,
								router,
								$elm$core$Platform$sendToApp(router),
								req)));
				}
			}
		}
	});
var $elm$http$Http$onEffects = F4(
	function (router, cmds, subs, state) {
		return A2(
			$elm$core$Task$andThen,
			function (reqs) {
				return $elm$core$Task$succeed(
					A2($elm$http$Http$State, reqs, subs));
			},
			A3($elm$http$Http$updateReqs, router, cmds, state.cy));
	});
var $elm$core$List$maybeCons = F3(
	function (f, mx, xs) {
		var _v0 = f(mx);
		if (!_v0.$) {
			var x = _v0.a;
			return A2($elm$core$List$cons, x, xs);
		} else {
			return xs;
		}
	});
var $elm$core$List$filterMap = F2(
	function (f, xs) {
		return A3(
			$elm$core$List$foldr,
			$elm$core$List$maybeCons(f),
			_List_Nil,
			xs);
	});
var $elm$http$Http$maybeSend = F4(
	function (router, desiredTracker, progress, _v0) {
		var actualTracker = _v0.a;
		var toMsg = _v0.b;
		return _Utils_eq(desiredTracker, actualTracker) ? $elm$core$Maybe$Just(
			A2(
				$elm$core$Platform$sendToApp,
				router,
				toMsg(progress))) : $elm$core$Maybe$Nothing;
	});
var $elm$http$Http$onSelfMsg = F3(
	function (router, _v0, state) {
		var tracker = _v0.a;
		var progress = _v0.b;
		return A2(
			$elm$core$Task$andThen,
			function (_v1) {
				return $elm$core$Task$succeed(state);
			},
			$elm$core$Task$sequence(
				A2(
					$elm$core$List$filterMap,
					A3($elm$http$Http$maybeSend, router, tracker, progress),
					state.cL)));
	});
var $elm$http$Http$Cancel = function (a) {
	return {$: 0, a: a};
};
var $elm$http$Http$cmdMap = F2(
	function (func, cmd) {
		if (!cmd.$) {
			var tracker = cmd.a;
			return $elm$http$Http$Cancel(tracker);
		} else {
			var r = cmd.a;
			return $elm$http$Http$Request(
				{
					c$: r.c$,
					c8: r.c8,
					dw: A2(_Http_mapExpect, func, r.dw),
					dG: r.dG,
					d0: r.d0,
					eD: r.eD,
					eG: r.eG,
					bZ: r.bZ
				});
		}
	});
var $elm$http$Http$MySub = F2(
	function (a, b) {
		return {$: 0, a: a, b: b};
	});
var $elm$http$Http$subMap = F2(
	function (func, _v0) {
		var tracker = _v0.a;
		var toMsg = _v0.b;
		return A2(
			$elm$http$Http$MySub,
			tracker,
			A2($elm$core$Basics$composeR, toMsg, func));
	});
_Platform_effectManagers['Http'] = _Platform_createManager($elm$http$Http$init, $elm$http$Http$onEffects, $elm$http$Http$onSelfMsg, $elm$http$Http$cmdMap, $elm$http$Http$subMap);
var $elm$http$Http$command = _Platform_leaf('Http');
var $elm$http$Http$subscription = _Platform_leaf('Http');
var $elm$http$Http$request = function (r) {
	return $elm$http$Http$command(
		$elm$http$Http$Request(
			{c$: false, c8: r.c8, dw: r.dw, dG: r.dG, d0: r.d0, eD: r.eD, eG: r.eG, bZ: r.bZ}));
};
var $author$project$Api$request = F5(
	function (method, path, body, decode, toMsg) {
		return $elm$http$Http$request(
			{
				c8: function () {
					if (!body.$) {
						var v = body.a;
						return $elm$http$Http$jsonBody(v);
					} else {
						return $elm$http$Http$emptyBody;
					}
				}(),
				dw: A2($author$project$Api$expect, toMsg, decode),
				dG: _List_Nil,
				d0: method,
				eD: $elm$core$Maybe$Nothing,
				eG: $elm$core$Maybe$Nothing,
				bZ: '/api' + path
			});
	});
var $author$project$Api$get = F2(
	function (path, decoder) {
		return A4(
			$author$project$Api$request,
			'GET',
			path,
			$elm$core$Maybe$Nothing,
			$author$project$Api$Json(decoder));
	});
var $elm$core$Result$map = F2(
	function (func, ra) {
		if (!ra.$) {
			var a = ra.a;
			return $elm$core$Result$Ok(
				func(a));
		} else {
			var e = ra.a;
			return $elm$core$Result$Err(e);
		}
	});
var $author$project$Api$Me = F2(
	function (user, via) {
		return {eN: user, eQ: via};
	});
var $elm$json$Json$Decode$int = _Json_decodeInt;
var $elm$json$Json$Decode$oneOf = _Json_oneOf;
var $author$project$Api$idDecoder = $elm$json$Json$Decode$oneOf(
	_List_fromArray(
		[
			$elm$json$Json$Decode$string,
			A2($elm$json$Json$Decode$map, $elm$core$String$fromInt, $elm$json$Json$Decode$int)
		]));
var $elm$json$Json$Decode$null = _Json_decodeNull;
var $elm$json$Json$Decode$nullable = function (decoder) {
	return $elm$json$Json$Decode$oneOf(
		_List_fromArray(
			[
				$elm$json$Json$Decode$null($elm$core$Maybe$Nothing),
				A2($elm$json$Json$Decode$map, $elm$core$Maybe$Just, decoder)
			]));
};
var $author$project$Api$opt = F2(
	function (field, d) {
		return $elm$json$Json$Decode$oneOf(
			_List_fromArray(
				[
					A2(
					$elm$json$Json$Decode$field,
					field,
					$elm$json$Json$Decode$nullable(d)),
					$elm$json$Json$Decode$succeed($elm$core$Maybe$Nothing)
				]));
	});
var $author$project$Api$meDecoder = A3(
	$elm$json$Json$Decode$map2,
	$author$project$Api$Me,
	A2(
		$author$project$Api$opt,
		'user',
		A3(
			$elm$json$Json$Decode$map2,
			F2(
				function (i, u) {
					return {S: i, cQ: u};
				}),
			A2($elm$json$Json$Decode$field, 'id', $author$project$Api$idDecoder),
			A2($elm$json$Json$Decode$field, 'username', $elm$json$Json$Decode$string))),
	$elm$json$Json$Decode$oneOf(
		_List_fromArray(
			[
				A2($elm$json$Json$Decode$field, 'via', $elm$json$Json$Decode$string),
				$elm$json$Json$Decode$succeed('session')
			])));
var $author$project$Api$me = function (toMsg) {
	return A3(
		$author$project$Api$get,
		'/me',
		$author$project$Api$meDecoder,
		function (r) {
			if ((r.$ === 1) && (r.a.$ === 1)) {
				return toMsg(
					$elm$core$Result$Ok($elm$core$Maybe$Nothing));
			} else {
				return toMsg(
					A2($elm$core$Result$map, $elm$core$Maybe$Just, r));
			}
		});
};
var $elm$time$Time$Posix = $elm$core$Basics$identity;
var $elm$time$Time$millisToPosix = $elm$core$Basics$identity;
var $author$project$Main$AppMsg = function (a) {
	return {$: 11, a: a};
};
var $author$project$Main$AppP = function (a) {
	return {$: 1, a: a};
};
var $author$project$Main$BackupsMsg = function (a) {
	return {$: 13, a: a};
};
var $author$project$Main$BackupsP = function (a) {
	return {$: 3, a: a};
};
var $author$project$Main$DashboardMsg = function (a) {
	return {$: 10, a: a};
};
var $author$project$Main$DashboardP = function (a) {
	return {$: 0, a: a};
};
var $author$project$Main$DeployMsg = function (a) {
	return {$: 12, a: a};
};
var $author$project$Main$DeployP = function (a) {
	return {$: 2, a: a};
};
var $author$project$Main$HealthMsg = function (a) {
	return {$: 14, a: a};
};
var $author$project$Main$HealthP = function (a) {
	return {$: 4, a: a};
};
var $author$project$Main$NotFoundP = {$: 6};
var $author$project$Main$SettingsMsg = function (a) {
	return {$: 15, a: a};
};
var $author$project$Main$SettingsP = function (a) {
	return {$: 5, a: a};
};
var $author$project$Pages$App$GotApp = function (a) {
	return {$: 0, a: a};
};
var $author$project$Pages$App$GotDeploys = function (a) {
	return {$: 1, a: a};
};
var $author$project$Pages$App$GotDomains = function (a) {
	return {$: 5, a: a};
};
var $author$project$Pages$App$GotEnv = function (a) {
	return {$: 4, a: a};
};
var $author$project$Pages$App$GotHealthPath = function (a) {
	return {$: 6, a: a};
};
var $author$project$Pages$App$GotMetrics = function (a) {
	return {$: 2, a: a};
};
var $author$project$Page$Loading = {$: 0};
var $elm$url$Url$percentEncode = _Url_percentEncode;
var $author$project$Api$app = function (name) {
	return '/apps/' + $elm$url$Url$percentEncode(name);
};
var $author$project$Api$AppDetail = F8(
	function (id, name, state, url, image, repo, port_, customDomains) {
		return {dj: customDomains, S: id, cg: image, cm: name, eh: port_, eo: repo, cH: state, bZ: url};
	});
var $author$project$Api$andMap = $elm$json$Json$Decode$map2($elm$core$Basics$apR);
var $elm$json$Json$Decode$list = _Json_decodeList;
var $author$project$Api$appDetailDecoder = A2(
	$author$project$Api$andMap,
	$elm$json$Json$Decode$oneOf(
		_List_fromArray(
			[
				A2(
				$elm$json$Json$Decode$field,
				'custom_domains',
				$elm$json$Json$Decode$list($elm$json$Json$Decode$string)),
				$elm$json$Json$Decode$succeed(_List_Nil)
			])),
	A2(
		$author$project$Api$andMap,
		A2($author$project$Api$opt, 'port', $elm$json$Json$Decode$int),
		A2(
			$author$project$Api$andMap,
			A2($author$project$Api$opt, 'repo', $elm$json$Json$Decode$string),
			A2(
				$author$project$Api$andMap,
				A2($author$project$Api$opt, 'image', $elm$json$Json$Decode$string),
				A2(
					$author$project$Api$andMap,
					A2($elm$json$Json$Decode$field, 'url', $elm$json$Json$Decode$string),
					A2(
						$author$project$Api$andMap,
						A2($elm$json$Json$Decode$field, 'state', $elm$json$Json$Decode$string),
						A2(
							$author$project$Api$andMap,
							A2($elm$json$Json$Decode$field, 'name', $elm$json$Json$Decode$string),
							A2(
								$author$project$Api$andMap,
								A2($elm$json$Json$Decode$field, 'id', $elm$json$Json$Decode$string),
								$elm$json$Json$Decode$succeed($author$project$Api$AppDetail)))))))));
var $author$project$Api$appDetail = function (name) {
	return A2(
		$author$project$Api$get,
		$author$project$Api$app(name) + '/summary',
		$author$project$Api$appDetailDecoder);
};
var $author$project$Api$MetricSample = F4(
	function (ts, cpu, mem, disk) {
		return {dh: cpu, $7: disk, d_: mem, eH: ts};
	});
var $elm$json$Json$Decode$float = _Json_decodeFloat;
var $elm$json$Json$Decode$map4 = _Json_map4;
var $author$project$Api$metricDecoder = A5(
	$elm$json$Json$Decode$map4,
	$author$project$Api$MetricSample,
	A2($elm$json$Json$Decode$field, 'ts', $elm$json$Json$Decode$string),
	A2($author$project$Api$opt, 'cpu_pct', $elm$json$Json$Decode$float),
	A2($author$project$Api$opt, 'mem_bytes', $elm$json$Json$Decode$float),
	A2($author$project$Api$opt, 'disk_bytes', $elm$json$Json$Decode$float));
var $author$project$Api$appMetrics = function (name) {
	return A2(
		$author$project$Api$get,
		$author$project$Api$app(name) + '/metrics?hours=24',
		$elm$json$Json$Decode$list($author$project$Api$metricDecoder));
};
var $author$project$Api$Deploy = F8(
	function (id, image, gitSha, status, error, createdAt, updatedAt, log) {
		return {bH: createdAt, b8: error, dE: gitSha, S: id, cg: image, dZ: log, bB: status, eL: updatedAt};
	});
var $author$project$Api$deployDecoder = A2(
	$author$project$Api$andMap,
	$elm$json$Json$Decode$oneOf(
		_List_fromArray(
			[
				A2($elm$json$Json$Decode$field, 'log', $elm$json$Json$Decode$string),
				$elm$json$Json$Decode$succeed('')
			])),
	A2(
		$author$project$Api$andMap,
		$elm$json$Json$Decode$oneOf(
			_List_fromArray(
				[
					A2($elm$json$Json$Decode$field, 'updated_at', $elm$json$Json$Decode$string),
					$elm$json$Json$Decode$succeed('')
				])),
		A2(
			$author$project$Api$andMap,
			A2($elm$json$Json$Decode$field, 'created_at', $elm$json$Json$Decode$string),
			A2(
				$author$project$Api$andMap,
				A2($author$project$Api$opt, 'error', $elm$json$Json$Decode$string),
				A2(
					$author$project$Api$andMap,
					A2($elm$json$Json$Decode$field, 'status', $elm$json$Json$Decode$string),
					A2(
						$author$project$Api$andMap,
						A2($author$project$Api$opt, 'git_sha', $elm$json$Json$Decode$string),
						A2(
							$author$project$Api$andMap,
							A2($elm$json$Json$Decode$field, 'image', $elm$json$Json$Decode$string),
							A2(
								$author$project$Api$andMap,
								A2($elm$json$Json$Decode$field, 'id', $elm$json$Json$Decode$string),
								$elm$json$Json$Decode$succeed($author$project$Api$Deploy)))))))));
var $author$project$Api$deploys = F2(
	function (name, limit) {
		return A2(
			$author$project$Api$get,
			$author$project$Api$app(name) + ('/deploys?limit=' + $elm$core$String$fromInt(limit)),
			$elm$json$Json$Decode$list($author$project$Api$deployDecoder));
	});
var $author$project$Api$domains = function (name) {
	return A2(
		$author$project$Api$get,
		$author$project$Api$app(name) + '/domains',
		$elm$json$Json$Decode$list($elm$json$Json$Decode$string));
};
var $elm$core$Set$Set_elm_builtin = $elm$core$Basics$identity;
var $elm$core$Set$empty = $elm$core$Dict$empty;
var $author$project$Api$EnvVar = F2(
	function (key, value) {
		return {bM: key, eO: value};
	});
var $author$project$Api$envVars = function (name) {
	return A2(
		$author$project$Api$get,
		$author$project$Api$app(name) + '/env',
		$elm$json$Json$Decode$list(
			A3(
				$elm$json$Json$Decode$map2,
				$author$project$Api$EnvVar,
				A2($elm$json$Json$Decode$field, 'key', $elm$json$Json$Decode$string),
				$elm$json$Json$Decode$oneOf(
					_List_fromArray(
						[
							A2($elm$json$Json$Decode$field, 'value', $elm$json$Json$Decode$string),
							$elm$json$Json$Decode$succeed('')
						])))));
};
var $author$project$Api$healthCheck = function (name) {
	return A2(
		$author$project$Api$get,
		$author$project$Api$app(name) + '/health-check',
		$elm$json$Json$Decode$nullable($elm$json$Json$Decode$string));
};
var $author$project$Pages$App$GotBackups = function (a) {
	return {$: 3, a: a};
};
var $author$project$Pages$App$LogsMsg = function (a) {
	return {$: 10, a: a};
};
var $author$project$Api$AppBackup = F4(
	function (date, key, size, lastModified) {
		return {dk: date, bM: key, dT: lastModified, cF: size};
	});
var $author$project$Api$appBackupDecoder = A5(
	$elm$json$Json$Decode$map4,
	$author$project$Api$AppBackup,
	A2($elm$json$Json$Decode$field, 'date', $elm$json$Json$Decode$string),
	A2($elm$json$Json$Decode$field, 'key', $elm$json$Json$Decode$string),
	$elm$json$Json$Decode$oneOf(
		_List_fromArray(
			[
				A2($elm$json$Json$Decode$field, 'size_bytes', $elm$json$Json$Decode$float),
				$elm$json$Json$Decode$succeed(0)
			])),
	A2($author$project$Api$opt, 'last_modified', $elm$json$Json$Decode$string));
var $author$project$Api$appBackups = function (name) {
	return A2(
		$author$project$Api$get,
		$author$project$Api$app(name) + '/backups',
		$elm$json$Json$Decode$list($author$project$Api$appBackupDecoder));
};
var $author$project$Logs$GotLog = function (a) {
	return {$: 0, a: a};
};
var $author$project$Api$Text = function (a) {
	return {$: 1, a: a};
};
var $author$project$Api$logs = F2(
	function (name, lines) {
		return A4(
			$author$project$Api$request,
			'GET',
			$author$project$Api$app(name) + ('/logs?lines=' + $elm$core$String$fromInt(lines)),
			$elm$core$Maybe$Nothing,
			$author$project$Api$Text($elm$core$Basics$identity));
	});
var $author$project$Logs$init = function (app) {
	return _Utils_Tuple2(
		{af: app, Q: true, aL: '', aP: 300, dZ: $author$project$Page$Loading, I: false, aR: true, a1: true},
		A3($author$project$Api$logs, app, 300, $author$project$Logs$GotLog));
};
var $elm$core$Platform$Cmd$map = _Platform_map;
var $elm$core$Platform$Cmd$none = $elm$core$Platform$Cmd$batch(_List_Nil);
var $author$project$Pages$App$setTab = F2(
	function (tab, model) {
		var m = _Utils_update(
			model,
			{g: $elm$core$Maybe$Nothing, K: tab});
		switch (tab) {
			case 2:
				var _v1 = m.T;
				if (_v1.$ === 1) {
					var _v2 = $author$project$Logs$init(m.cm);
					var l = _v2.a;
					var c = _v2.b;
					return _Utils_Tuple2(
						_Utils_update(
							m,
							{
								T: $elm$core$Maybe$Just(l)
							}),
						A2($elm$core$Platform$Cmd$map, $author$project$Pages$App$LogsMsg, c));
				} else {
					return _Utils_Tuple2(m, $elm$core$Platform$Cmd$none);
				}
			case 3:
				return m.bn ? _Utils_Tuple2(m, $elm$core$Platform$Cmd$none) : _Utils_Tuple2(
					_Utils_update(
						m,
						{bn: true}),
					A2($author$project$Api$appBackups, m.cm, $author$project$Pages$App$GotBackups));
			default:
				return _Utils_Tuple2(m, $elm$core$Platform$Cmd$none);
		}
	});
var $author$project$Pages$App$init = F2(
	function (name, tab) {
		var m = {ae: false, af: $author$project$Page$Loading, g: $elm$core$Maybe$Nothing, a5: $author$project$Page$Loading, bn: false, m: $elm$core$Maybe$Nothing, a7: $elm$core$Maybe$Nothing, aj: false, ak: $author$project$Page$Loading, a9: $author$project$Page$Loading, al: '', aJ: $author$project$Page$Loading, aN: $author$project$Page$Loading, cf: $elm$core$Maybe$Nothing, T: $elm$core$Maybe$Nothing, aQ: $author$project$Page$Loading, cm: name, at: '', W: '', av: '', az: $elm$core$Set$empty, ab: false, aA: false, aB: false, aC: false, K: 0, a_: ''};
		var _v0 = A2($author$project$Pages$App$setTab, tab, m);
		var m2 = _v0.a;
		var tabCmd = _v0.b;
		return _Utils_Tuple2(
			m2,
			$elm$core$Platform$Cmd$batch(
				_List_fromArray(
					[
						A2($author$project$Api$appDetail, name, $author$project$Pages$App$GotApp),
						A3($author$project$Api$deploys, name, 20, $author$project$Pages$App$GotDeploys),
						A2($author$project$Api$appMetrics, name, $author$project$Pages$App$GotMetrics),
						A2($author$project$Api$envVars, name, $author$project$Pages$App$GotEnv),
						A2($author$project$Api$domains, name, $author$project$Pages$App$GotDomains),
						A2($author$project$Api$healthCheck, name, $author$project$Pages$App$GotHealthPath),
						tabCmd
					])));
	});
var $author$project$Pages$Backups$GotCatalog = function (a) {
	return {$: 0, a: a};
};
var $author$project$Pages$Backups$GotStatus = function (a) {
	return {$: 1, a: a};
};
var $author$project$Api$BackupCatalogEntry = F6(
	function (id, appName, key, size, status, createdAt) {
		return {c0: appName, bH: createdAt, S: id, bM: key, cF: size, bB: status};
	});
var $elm$json$Json$Decode$map6 = _Json_map6;
var $author$project$Api$catalogDecoder = A7(
	$elm$json$Json$Decode$map6,
	$author$project$Api$BackupCatalogEntry,
	A2(
		$elm$json$Json$Decode$field,
		'id',
		$elm$json$Json$Decode$oneOf(
			_List_fromArray(
				[
					$elm$json$Json$Decode$string,
					A2($elm$json$Json$Decode$map, $elm$core$String$fromInt, $elm$json$Json$Decode$int)
				]))),
	A2($elm$json$Json$Decode$field, 'app_name', $elm$json$Json$Decode$string),
	A2($elm$json$Json$Decode$field, 's3_key', $elm$json$Json$Decode$string),
	$elm$json$Json$Decode$oneOf(
		_List_fromArray(
			[
				A2($elm$json$Json$Decode$field, 'size_bytes', $elm$json$Json$Decode$float),
				$elm$json$Json$Decode$succeed(0)
			])),
	$elm$json$Json$Decode$oneOf(
		_List_fromArray(
			[
				A2($elm$json$Json$Decode$field, 'status', $elm$json$Json$Decode$string),
				$elm$json$Json$Decode$succeed('')
			])),
	A2($elm$json$Json$Decode$field, 'created_at', $elm$json$Json$Decode$string));
var $author$project$Api$backupCatalog = A2(
	$author$project$Api$get,
	'/backups/catalog',
	$elm$json$Json$Decode$list($author$project$Api$catalogDecoder));
var $author$project$Api$BackupStatus = F2(
	function (lastDate, lastReport) {
		return {dO: lastDate, dU: lastReport};
	});
var $author$project$Api$BackupReport = F3(
	function (ranAt, succeeded, failed) {
		return {dC: failed, ej: ranAt, ez: succeeded};
	});
var $elm$json$Json$Decode$index = _Json_decodeIndex;
var $elm$json$Json$Decode$map3 = _Json_map3;
var $elm$core$Tuple$pair = F2(
	function (a, b) {
		return _Utils_Tuple2(a, b);
	});
var $author$project$Api$reportDecoder = A4(
	$elm$json$Json$Decode$map3,
	$author$project$Api$BackupReport,
	A2($elm$json$Json$Decode$field, 'ran_at', $elm$json$Json$Decode$string),
	A2(
		$elm$json$Json$Decode$field,
		'succeeded',
		$elm$json$Json$Decode$list($elm$json$Json$Decode$string)),
	A2(
		$elm$json$Json$Decode$field,
		'failed',
		$elm$json$Json$Decode$list(
			A3(
				$elm$json$Json$Decode$map2,
				$elm$core$Tuple$pair,
				A2($elm$json$Json$Decode$index, 0, $elm$json$Json$Decode$string),
				A2($elm$json$Json$Decode$index, 1, $elm$json$Json$Decode$string)))));
var $author$project$Api$backupStatusDecoder = A3(
	$elm$json$Json$Decode$map2,
	$author$project$Api$BackupStatus,
	A2($author$project$Api$opt, 'last_backup_date', $elm$json$Json$Decode$string),
	A2($author$project$Api$opt, 'last_backup_report', $author$project$Api$reportDecoder));
var $author$project$Api$backupStatus = A2($author$project$Api$get, '/backups/status', $author$project$Api$backupStatusDecoder);
var $author$project$Pages$Backups$refresh = function (_v0) {
	return $elm$core$Platform$Cmd$batch(
		_List_fromArray(
			[
				$author$project$Api$backupCatalog($author$project$Pages$Backups$GotCatalog),
				$author$project$Api$backupStatus($author$project$Pages$Backups$GotStatus)
			]));
};
var $author$project$Pages$Backups$init = function () {
	var m = {af: 'all', aG: $author$project$Page$Loading, aS: false, bB: $author$project$Page$Loading};
	return _Utils_Tuple2(
		m,
		$author$project$Pages$Backups$refresh(m));
}();
var $author$project$Pages$Dashboard$GotApps = function (a) {
	return {$: 0, a: a};
};
var $author$project$Pages$Dashboard$GotHealth = function (a) {
	return {$: 2, a: a};
};
var $author$project$Pages$Dashboard$GotMetrics = function (a) {
	return {$: 3, a: a};
};
var $author$project$Pages$Dashboard$GotStatus = function (a) {
	return {$: 1, a: a};
};
var $author$project$Api$AppSummary = F7(
	function (id, name, state, url, lastDeployStatus, lastDeploySha, lastDeployAt) {
		return {S: id, dP: lastDeployAt, dQ: lastDeploySha, dR: lastDeployStatus, cm: name, cH: state, bZ: url};
	});
var $author$project$Api$appSummaryDecoder = A2(
	$author$project$Api$andMap,
	A2($author$project$Api$opt, 'last_deploy_at', $elm$json$Json$Decode$string),
	A2(
		$author$project$Api$andMap,
		A2($author$project$Api$opt, 'last_deploy_sha', $elm$json$Json$Decode$string),
		A2(
			$author$project$Api$andMap,
			A2($author$project$Api$opt, 'last_deploy_status', $elm$json$Json$Decode$string),
			A2(
				$author$project$Api$andMap,
				A2($elm$json$Json$Decode$field, 'url', $elm$json$Json$Decode$string),
				A2(
					$author$project$Api$andMap,
					A2($elm$json$Json$Decode$field, 'state', $elm$json$Json$Decode$string),
					A2(
						$author$project$Api$andMap,
						A2($elm$json$Json$Decode$field, 'name', $elm$json$Json$Decode$string),
						A2(
							$author$project$Api$andMap,
							A2($elm$json$Json$Decode$field, 'id', $elm$json$Json$Decode$string),
							$elm$json$Json$Decode$succeed($author$project$Api$AppSummary))))))));
var $author$project$Api$appsSummary = A2(
	$author$project$Api$get,
	'/apps/summary',
	$elm$json$Json$Decode$list($author$project$Api$appSummaryDecoder));
var $author$project$Api$HealthSummary = F4(
	function (ok, warn, fail, unknown) {
		return {dB: fail, eb: ok, eJ: unknown, eS: warn};
	});
var $author$project$Api$ServerHealth = F7(
	function (checkedAt, hostCheckedAt, hostname, os, uptimeSecs, summary, checks) {
		return {dc: checkedAt, dd: checks, dJ: hostCheckedAt, dK: hostname, ef: os, cM: summary, eM: uptimeSecs};
	});
var $author$project$Api$HealthCheck = F7(
	function (id, group, title, status, summary, detail, fix) {
		return {dn: detail, dD: fix, dF: group, S: id, bB: status, cM: summary, eE: title};
	});
var $author$project$Api$Fail = 2;
var $author$project$Api$Ok_ = 0;
var $author$project$Api$Unknown = 3;
var $author$project$Api$Warn = 1;
var $author$project$Api$checkStatusDecoder = A2(
	$elm$json$Json$Decode$map,
	function (s) {
		switch (s) {
			case 'ok':
				return 0;
			case 'warn':
				return 1;
			case 'fail':
				return 2;
			default:
				return 3;
		}
	},
	$elm$json$Json$Decode$string);
var $author$project$Api$checkDecoder = A2(
	$author$project$Api$andMap,
	A2($author$project$Api$opt, 'fix', $elm$json$Json$Decode$string),
	A2(
		$author$project$Api$andMap,
		A2($author$project$Api$opt, 'detail', $elm$json$Json$Decode$string),
		A2(
			$author$project$Api$andMap,
			$elm$json$Json$Decode$oneOf(
				_List_fromArray(
					[
						A2($elm$json$Json$Decode$field, 'summary', $elm$json$Json$Decode$string),
						$elm$json$Json$Decode$succeed('')
					])),
			A2(
				$author$project$Api$andMap,
				A2($elm$json$Json$Decode$field, 'status', $author$project$Api$checkStatusDecoder),
				A2(
					$author$project$Api$andMap,
					A2($elm$json$Json$Decode$field, 'title', $elm$json$Json$Decode$string),
					A2(
						$author$project$Api$andMap,
						A2($elm$json$Json$Decode$field, 'group', $elm$json$Json$Decode$string),
						A2(
							$author$project$Api$andMap,
							A2($elm$json$Json$Decode$field, 'id', $elm$json$Json$Decode$string),
							$elm$json$Json$Decode$succeed($author$project$Api$HealthCheck))))))));
var $author$project$Api$healthDecoder = A2(
	$author$project$Api$andMap,
	A2(
		$elm$json$Json$Decode$field,
		'checks',
		$elm$json$Json$Decode$list($author$project$Api$checkDecoder)),
	A2(
		$author$project$Api$andMap,
		A2(
			$elm$json$Json$Decode$field,
			'summary',
			A5(
				$elm$json$Json$Decode$map4,
				$author$project$Api$HealthSummary,
				A2($elm$json$Json$Decode$field, 'ok', $elm$json$Json$Decode$int),
				A2($elm$json$Json$Decode$field, 'warn', $elm$json$Json$Decode$int),
				A2($elm$json$Json$Decode$field, 'fail', $elm$json$Json$Decode$int),
				A2($elm$json$Json$Decode$field, 'unknown', $elm$json$Json$Decode$int))),
		A2(
			$author$project$Api$andMap,
			A2($author$project$Api$opt, 'uptime_secs', $elm$json$Json$Decode$int),
			A2(
				$author$project$Api$andMap,
				A2($author$project$Api$opt, 'os', $elm$json$Json$Decode$string),
				A2(
					$author$project$Api$andMap,
					A2($author$project$Api$opt, 'hostname', $elm$json$Json$Decode$string),
					A2(
						$author$project$Api$andMap,
						A2($author$project$Api$opt, 'host_checked_at', $elm$json$Json$Decode$string),
						A2(
							$author$project$Api$andMap,
							A2($elm$json$Json$Decode$field, 'checked_at', $elm$json$Json$Decode$string),
							$elm$json$Json$Decode$succeed($author$project$Api$ServerHealth))))))));
var $author$project$Api$serverHealth = A2($author$project$Api$get, '/server/health', $author$project$Api$healthDecoder);
var $author$project$Api$serverMetrics = A2(
	$author$project$Api$get,
	'/metrics/server?hours=24',
	$elm$json$Json$Decode$list($author$project$Api$metricDecoder));
var $author$project$Pages$Dashboard$refresh = function (_v0) {
	return $elm$core$Platform$Cmd$batch(
		_List_fromArray(
			[
				$author$project$Api$appsSummary($author$project$Pages$Dashboard$GotApps),
				$author$project$Api$backupStatus($author$project$Pages$Dashboard$GotStatus),
				$author$project$Api$serverHealth($author$project$Pages$Dashboard$GotHealth),
				$author$project$Api$serverMetrics($author$project$Pages$Dashboard$GotMetrics)
			]));
};
var $author$project$Pages$Dashboard$init = function () {
	var m = {O: $author$project$Page$Loading, g: $elm$core$Maybe$Nothing, m: $elm$core$Set$empty, aL: '', ba: $author$project$Page$Loading, cf: $elm$core$Maybe$Nothing, aQ: $author$project$Page$Loading, bB: $author$project$Page$Loading};
	return _Utils_Tuple2(
		m,
		$author$project$Pages$Dashboard$refresh(m));
}();
var $author$project$Pages$Deploy$GotApp = function (a) {
	return {$: 1, a: a};
};
var $author$project$Pages$Deploy$GotDeploys = function (a) {
	return {$: 0, a: a};
};
var $author$project$Pages$Deploy$refresh = function (model) {
	return $elm$core$Platform$Cmd$batch(
		_List_fromArray(
			[
				A3($author$project$Api$deploys, model.cm, 50, $author$project$Pages$Deploy$GotDeploys),
				A2($author$project$Api$appDetail, model.cm, $author$project$Pages$Deploy$GotApp)
			]));
};
var $author$project$Pages$Deploy$init = F2(
	function (name, deployId) {
		var m = {ak: $author$project$Page$Loading, S: deployId, T: $elm$core$Maybe$Nothing, cm: name, eo: $elm$core$Maybe$Nothing};
		return _Utils_Tuple2(
			m,
			$author$project$Pages$Deploy$refresh(m));
	});
var $author$project$Pages$Health$GotHealth = function (a) {
	return {$: 0, a: a};
};
var $author$project$Pages$Health$Idle = {$: 0};
var $author$project$Pages$Health$init = _Utils_Tuple2(
	{g: $elm$core$Maybe$Nothing, ah: true, ba: $author$project$Page$Loading, aw: $elm$core$Set$empty, D: $author$project$Pages$Health$Idle},
	$author$project$Api$serverHealth($author$project$Pages$Health$GotHealth));
var $author$project$Pages$Settings$blankS3 = {bF: '', bG: '', bJ: '', bQ: '', bT: '', cD: ''};
var $author$project$Pages$Settings$GotGhcr = function (a) {
	return {$: 4, a: a};
};
var $author$project$Pages$Settings$GotInfo = function (a) {
	return {$: 0, a: a};
};
var $author$project$Pages$Settings$GotMcp = function (a) {
	return {$: 2, a: a};
};
var $author$project$Pages$Settings$GotS3 = function (a) {
	return {$: 3, a: a};
};
var $author$project$Pages$Settings$GotUsers = function (a) {
	return {$: 1, a: a};
};
var $author$project$Api$GhcrConfig = F2(
	function (configured, token) {
		return {dg: configured, eF: token};
	});
var $elm$json$Json$Decode$bool = _Json_decodeBool;
var $author$project$Api$ghcrDecoder = A3(
	$elm$json$Json$Decode$map2,
	$author$project$Api$GhcrConfig,
	$elm$json$Json$Decode$oneOf(
		_List_fromArray(
			[
				A2($elm$json$Json$Decode$field, 'configured', $elm$json$Json$Decode$bool),
				$elm$json$Json$Decode$succeed(false)
			])),
	A2($author$project$Api$opt, 'token', $elm$json$Json$Decode$string));
var $author$project$Api$ghcrConfig = A2($author$project$Api$get, '/config/ghcr', $author$project$Api$ghcrDecoder);
var $author$project$Api$McpConnection = F5(
	function (id, clientName, readOnly, lastUsedAt, approvedBy) {
		return {c1: approvedBy, df: clientName, S: id, dV: lastUsedAt, ek: readOnly};
	});
var $elm$json$Json$Decode$map5 = _Json_map5;
var $author$project$Api$mcpDecoder = A6(
	$elm$json$Json$Decode$map5,
	$author$project$Api$McpConnection,
	A2($elm$json$Json$Decode$field, 'id', $elm$json$Json$Decode$string),
	$elm$json$Json$Decode$oneOf(
		_List_fromArray(
			[
				A2($elm$json$Json$Decode$field, 'client_name', $elm$json$Json$Decode$string),
				$elm$json$Json$Decode$succeed('Unnamed client')
			])),
	$elm$json$Json$Decode$oneOf(
		_List_fromArray(
			[
				A2($elm$json$Json$Decode$field, 'read_only', $elm$json$Json$Decode$bool),
				$elm$json$Json$Decode$succeed(false)
			])),
	A2($author$project$Api$opt, 'last_used_at', $elm$json$Json$Decode$string),
	A2($author$project$Api$opt, 'approved_by', $elm$json$Json$Decode$string));
var $author$project$Api$mcpConnections = A2(
	$author$project$Api$get,
	'/mcp/connections',
	$elm$json$Json$Decode$list($author$project$Api$mcpDecoder));
var $author$project$Api$S3Config = F5(
	function (accessKeyId, bucket, region, endpoint, pathPrefix) {
		return {bF: accessKeyId, bG: bucket, bJ: endpoint, bQ: pathPrefix, bT: region};
	});
var $author$project$Api$s3Decoder = A6(
	$elm$json$Json$Decode$map5,
	$author$project$Api$S3Config,
	A2($elm$json$Json$Decode$field, 'access_key_id', $elm$json$Json$Decode$string),
	A2($elm$json$Json$Decode$field, 'bucket', $elm$json$Json$Decode$string),
	A2($elm$json$Json$Decode$field, 'region', $elm$json$Json$Decode$string),
	A2($author$project$Api$opt, 'endpoint', $elm$json$Json$Decode$string),
	A2($author$project$Api$opt, 'path_prefix', $elm$json$Json$Decode$string));
var $author$project$Api$s3Config = function (toMsg) {
	return A3(
		$author$project$Api$get,
		'/config/s3',
		$author$project$Api$s3Decoder,
		function (r) {
			if ((r.$ === 1) && (r.a.$ === 1)) {
				return toMsg(
					$elm$core$Result$Ok($elm$core$Maybe$Nothing));
			} else {
				return toMsg(
					A2($elm$core$Result$map, $elm$core$Maybe$Just, r));
			}
		});
};
var $author$project$Api$ServerInfo = F8(
	function (version, domain, adminHost, dockerVersion, platform, appsTotal, appsRunning, localDev) {
		return {c_: adminHost, c2: appsRunning, c3: appsTotal, dr: dockerVersion, ds: domain, dY: localDev, eg: platform, eP: version};
	});
var $author$project$Api$serverInfoDecoder = A2(
	$author$project$Api$andMap,
	$elm$json$Json$Decode$oneOf(
		_List_fromArray(
			[
				A2($elm$json$Json$Decode$field, 'local_dev', $elm$json$Json$Decode$bool),
				$elm$json$Json$Decode$succeed(false)
			])),
	A2(
		$author$project$Api$andMap,
		$elm$json$Json$Decode$oneOf(
			_List_fromArray(
				[
					A2($elm$json$Json$Decode$field, 'apps_running', $elm$json$Json$Decode$int),
					$elm$json$Json$Decode$succeed(0)
				])),
		A2(
			$author$project$Api$andMap,
			$elm$json$Json$Decode$oneOf(
				_List_fromArray(
					[
						A2($elm$json$Json$Decode$field, 'apps_total', $elm$json$Json$Decode$int),
						$elm$json$Json$Decode$succeed(0)
					])),
			A2(
				$author$project$Api$andMap,
				A2($author$project$Api$opt, 'platform', $elm$json$Json$Decode$string),
				A2(
					$author$project$Api$andMap,
					A2($author$project$Api$opt, 'docker_version', $elm$json$Json$Decode$string),
					A2(
						$author$project$Api$andMap,
						A2($author$project$Api$opt, 'admin_host', $elm$json$Json$Decode$string),
						A2(
							$author$project$Api$andMap,
							A2($author$project$Api$opt, 'domain', $elm$json$Json$Decode$string),
							A2(
								$author$project$Api$andMap,
								A2($elm$json$Json$Decode$field, 'version', $elm$json$Json$Decode$string),
								$elm$json$Json$Decode$succeed($author$project$Api$ServerInfo)))))))));
var $author$project$Api$serverInfo = A2($author$project$Api$get, '/server/info', $author$project$Api$serverInfoDecoder);
var $author$project$Api$User = F4(
	function (id, username, createdAt, lastLoginAt) {
		return {bH: createdAt, S: id, dS: lastLoginAt, cQ: username};
	});
var $author$project$Api$userDecoder = A5(
	$elm$json$Json$Decode$map4,
	$author$project$Api$User,
	A2($elm$json$Json$Decode$field, 'id', $author$project$Api$idDecoder),
	A2($elm$json$Json$Decode$field, 'username', $elm$json$Json$Decode$string),
	A2($author$project$Api$opt, 'created_at', $elm$json$Json$Decode$string),
	A2($author$project$Api$opt, 'last_login_at', $elm$json$Json$Decode$string));
var $author$project$Api$users = A2(
	$author$project$Api$get,
	'/users',
	$elm$json$Json$Decode$list($author$project$Api$userDecoder));
var $author$project$Pages$Settings$refresh = function (_v0) {
	return $elm$core$Platform$Cmd$batch(
		_List_fromArray(
			[
				$author$project$Api$serverInfo($author$project$Pages$Settings$GotInfo),
				$author$project$Api$users($author$project$Pages$Settings$GotUsers),
				$author$project$Api$mcpConnections($author$project$Pages$Settings$GotMcp),
				$author$project$Api$s3Config($author$project$Pages$Settings$GotS3),
				$author$project$Api$ghcrConfig($author$project$Pages$Settings$GotGhcr)
			]));
};
var $author$project$Pages$Settings$init = function () {
	var m = {aF: false, g: $elm$core$Maybe$Nothing, aH: false, ai: '', L: false, aM: $author$project$Page$Loading, R: '', bb: $author$project$Page$Loading, bd: $author$project$Page$Loading, as: false, X: '', au: '', Y: '', aT: $author$project$Page$Loading, t: $author$project$Pages$Settings$blankS3, aU: false, aV: false, aW: false, aX: false, bj: $author$project$Page$Loading};
	return _Utils_Tuple2(
		m,
		$author$project$Pages$Settings$refresh(m));
}();
var $author$project$Main$wrap = F3(
	function (toPage, toMsg, _v0) {
		var m = _v0.a;
		var c = _v0.b;
		return _Utils_Tuple2(
			toPage(m),
			A2($elm$core$Platform$Cmd$map, toMsg, c));
	});
var $author$project$Main$open = function (route) {
	switch (route.$) {
		case 0:
			return A3($author$project$Main$wrap, $author$project$Main$DashboardP, $author$project$Main$DashboardMsg, $author$project$Pages$Dashboard$init);
		case 1:
			var name = route.a;
			var tab = route.b;
			return A3(
				$author$project$Main$wrap,
				$author$project$Main$AppP,
				$author$project$Main$AppMsg,
				A2($author$project$Pages$App$init, name, tab));
		case 2:
			var name = route.a;
			var id = route.b;
			return A3(
				$author$project$Main$wrap,
				$author$project$Main$DeployP,
				$author$project$Main$DeployMsg,
				A2($author$project$Pages$Deploy$init, name, id));
		case 3:
			return A3($author$project$Main$wrap, $author$project$Main$BackupsP, $author$project$Main$BackupsMsg, $author$project$Pages$Backups$init);
		case 4:
			return A3($author$project$Main$wrap, $author$project$Main$HealthP, $author$project$Main$HealthMsg, $author$project$Pages$Health$init);
		case 5:
			return A3($author$project$Main$wrap, $author$project$Main$SettingsP, $author$project$Main$SettingsMsg, $author$project$Pages$Settings$init);
		default:
			return _Utils_Tuple2($author$project$Main$NotFoundP, $elm$core$Platform$Cmd$none);
	}
};
var $elm$time$Time$utc = A2($elm$time$Time$Zone, 0, _List_Nil);
var $author$project$Main$init = F3(
	function (flags, url, key) {
		var route = $author$project$Route$fromUrl(url);
		var origin = _Utils_ap(
			function () {
				var _v1 = url.ei;
				if (_v1 === 1) {
					return 'https://';
				} else {
					return 'http://';
				}
			}(),
			_Utils_ap(
				url.dI,
				function () {
					var _v2 = url.eh;
					if (!_v2.$) {
						var p = _v2.a;
						return ':' + $elm$core$String$fromInt(p);
					} else {
						return '';
					}
				}()));
		var _v0 = $author$project$Main$open(route);
		var page = _v0.a;
		var cmd = _v0.b;
		return _Utils_Tuple2(
			{
				a6: $elm$core$Dict$empty,
				bM: key,
				ar: $elm$core$Maybe$Nothing,
				E: false,
				Z: $elm$time$Time$millisToPosix(flags.Z),
				bv: origin,
				l: page,
				ac: route,
				N: flags.N,
				aZ: $elm$core$Maybe$Nothing,
				bD: 0,
				bk: true,
				cX: $elm$time$Time$utc
			},
			$elm$core$Platform$Cmd$batch(
				_List_fromArray(
					[
						cmd,
						A2($elm$core$Task$perform, $author$project$Main$GotZone, $elm$time$Time$here),
						$author$project$Api$me($author$project$Main$GotMe)
					])));
	});
var $author$project$Main$Now = function (a) {
	return {$: 2, a: a};
};
var $author$project$Main$Visibility = function (a) {
	return {$: 5, a: a};
};
var $elm$core$Platform$Sub$batch = _Platform_batch;
var $elm$time$Time$Every = F2(
	function (a, b) {
		return {$: 0, a: a, b: b};
	});
var $elm$time$Time$State = F2(
	function (taggers, processes) {
		return {cv: processes, cN: taggers};
	});
var $elm$time$Time$init = $elm$core$Task$succeed(
	A2($elm$time$Time$State, $elm$core$Dict$empty, $elm$core$Dict$empty));
var $elm$time$Time$addMySub = F2(
	function (_v0, state) {
		var interval = _v0.a;
		var tagger = _v0.b;
		var _v1 = A2($elm$core$Dict$get, interval, state);
		if (_v1.$ === 1) {
			return A3(
				$elm$core$Dict$insert,
				interval,
				_List_fromArray(
					[tagger]),
				state);
		} else {
			var taggers = _v1.a;
			return A3(
				$elm$core$Dict$insert,
				interval,
				A2($elm$core$List$cons, tagger, taggers),
				state);
		}
	});
var $elm$core$Dict$foldl = F3(
	function (func, acc, dict) {
		foldl:
		while (true) {
			if (dict.$ === -2) {
				return acc;
			} else {
				var key = dict.b;
				var value = dict.c;
				var left = dict.d;
				var right = dict.e;
				var $temp$func = func,
					$temp$acc = A3(
					func,
					key,
					value,
					A3($elm$core$Dict$foldl, func, acc, left)),
					$temp$dict = right;
				func = $temp$func;
				acc = $temp$acc;
				dict = $temp$dict;
				continue foldl;
			}
		}
	});
var $elm$core$Dict$merge = F6(
	function (leftStep, bothStep, rightStep, leftDict, rightDict, initialResult) {
		var stepState = F3(
			function (rKey, rValue, _v0) {
				stepState:
				while (true) {
					var list = _v0.a;
					var result = _v0.b;
					if (!list.b) {
						return _Utils_Tuple2(
							list,
							A3(rightStep, rKey, rValue, result));
					} else {
						var _v2 = list.a;
						var lKey = _v2.a;
						var lValue = _v2.b;
						var rest = list.b;
						if (_Utils_cmp(lKey, rKey) < 0) {
							var $temp$rKey = rKey,
								$temp$rValue = rValue,
								$temp$_v0 = _Utils_Tuple2(
								rest,
								A3(leftStep, lKey, lValue, result));
							rKey = $temp$rKey;
							rValue = $temp$rValue;
							_v0 = $temp$_v0;
							continue stepState;
						} else {
							if (_Utils_cmp(lKey, rKey) > 0) {
								return _Utils_Tuple2(
									list,
									A3(rightStep, rKey, rValue, result));
							} else {
								return _Utils_Tuple2(
									rest,
									A4(bothStep, lKey, lValue, rValue, result));
							}
						}
					}
				}
			});
		var _v3 = A3(
			$elm$core$Dict$foldl,
			stepState,
			_Utils_Tuple2(
				$elm$core$Dict$toList(leftDict),
				initialResult),
			rightDict);
		var leftovers = _v3.a;
		var intermediateResult = _v3.b;
		return A3(
			$elm$core$List$foldl,
			F2(
				function (_v4, result) {
					var k = _v4.a;
					var v = _v4.b;
					return A3(leftStep, k, v, result);
				}),
			intermediateResult,
			leftovers);
	});
var $elm$time$Time$setInterval = _Time_setInterval;
var $elm$time$Time$spawnHelp = F3(
	function (router, intervals, processes) {
		if (!intervals.b) {
			return $elm$core$Task$succeed(processes);
		} else {
			var interval = intervals.a;
			var rest = intervals.b;
			var spawnTimer = $elm$core$Process$spawn(
				A2(
					$elm$time$Time$setInterval,
					interval,
					A2($elm$core$Platform$sendToSelf, router, interval)));
			var spawnRest = function (id) {
				return A3(
					$elm$time$Time$spawnHelp,
					router,
					rest,
					A3($elm$core$Dict$insert, interval, id, processes));
			};
			return A2($elm$core$Task$andThen, spawnRest, spawnTimer);
		}
	});
var $elm$time$Time$onEffects = F3(
	function (router, subs, _v0) {
		var processes = _v0.cv;
		var rightStep = F3(
			function (_v6, id, _v7) {
				var spawns = _v7.a;
				var existing = _v7.b;
				var kills = _v7.c;
				return _Utils_Tuple3(
					spawns,
					existing,
					A2(
						$elm$core$Task$andThen,
						function (_v5) {
							return kills;
						},
						$elm$core$Process$kill(id)));
			});
		var newTaggers = A3($elm$core$List$foldl, $elm$time$Time$addMySub, $elm$core$Dict$empty, subs);
		var leftStep = F3(
			function (interval, taggers, _v4) {
				var spawns = _v4.a;
				var existing = _v4.b;
				var kills = _v4.c;
				return _Utils_Tuple3(
					A2($elm$core$List$cons, interval, spawns),
					existing,
					kills);
			});
		var bothStep = F4(
			function (interval, taggers, id, _v3) {
				var spawns = _v3.a;
				var existing = _v3.b;
				var kills = _v3.c;
				return _Utils_Tuple3(
					spawns,
					A3($elm$core$Dict$insert, interval, id, existing),
					kills);
			});
		var _v1 = A6(
			$elm$core$Dict$merge,
			leftStep,
			bothStep,
			rightStep,
			newTaggers,
			processes,
			_Utils_Tuple3(
				_List_Nil,
				$elm$core$Dict$empty,
				$elm$core$Task$succeed(0)));
		var spawnList = _v1.a;
		var existingDict = _v1.b;
		var killTask = _v1.c;
		return A2(
			$elm$core$Task$andThen,
			function (newProcesses) {
				return $elm$core$Task$succeed(
					A2($elm$time$Time$State, newTaggers, newProcesses));
			},
			A2(
				$elm$core$Task$andThen,
				function (_v2) {
					return A3($elm$time$Time$spawnHelp, router, spawnList, existingDict);
				},
				killTask));
	});
var $elm$time$Time$now = _Time_now($elm$time$Time$millisToPosix);
var $elm$time$Time$onSelfMsg = F3(
	function (router, interval, state) {
		var _v0 = A2($elm$core$Dict$get, interval, state.cN);
		if (_v0.$ === 1) {
			return $elm$core$Task$succeed(state);
		} else {
			var taggers = _v0.a;
			var tellTaggers = function (time) {
				return $elm$core$Task$sequence(
					A2(
						$elm$core$List$map,
						function (tagger) {
							return A2(
								$elm$core$Platform$sendToApp,
								router,
								tagger(time));
						},
						taggers));
			};
			return A2(
				$elm$core$Task$andThen,
				function (_v1) {
					return $elm$core$Task$succeed(state);
				},
				A2($elm$core$Task$andThen, tellTaggers, $elm$time$Time$now));
		}
	});
var $elm$core$Basics$composeL = F3(
	function (g, f, x) {
		return g(
			f(x));
	});
var $elm$time$Time$subMap = F2(
	function (f, _v0) {
		var interval = _v0.a;
		var tagger = _v0.b;
		return A2(
			$elm$time$Time$Every,
			interval,
			A2($elm$core$Basics$composeL, f, tagger));
	});
_Platform_effectManagers['Time'] = _Platform_createManager($elm$time$Time$init, $elm$time$Time$onEffects, $elm$time$Time$onSelfMsg, 0, $elm$time$Time$subMap);
var $elm$time$Time$subscription = _Platform_leaf('Time');
var $elm$time$Time$every = F2(
	function (interval, tagger) {
		return $elm$time$Time$subscription(
			A2($elm$time$Time$Every, interval, tagger));
	});
var $elm$core$Platform$Sub$map = _Platform_map;
var $elm$core$Platform$Sub$none = $elm$core$Platform$Sub$batch(_List_Nil);
var $elm$browser$Browser$Events$Document = 0;
var $elm$browser$Browser$Events$MySub = F3(
	function (a, b, c) {
		return {$: 0, a: a, b: b, c: c};
	});
var $elm$browser$Browser$Events$State = F2(
	function (subs, pids) {
		return {ct: pids, cL: subs};
	});
var $elm$browser$Browser$Events$init = $elm$core$Task$succeed(
	A2($elm$browser$Browser$Events$State, _List_Nil, $elm$core$Dict$empty));
var $elm$browser$Browser$Events$nodeToKey = function (node) {
	if (!node) {
		return 'd_';
	} else {
		return 'w_';
	}
};
var $elm$browser$Browser$Events$addKey = function (sub) {
	var node = sub.a;
	var name = sub.b;
	return _Utils_Tuple2(
		_Utils_ap(
			$elm$browser$Browser$Events$nodeToKey(node),
			name),
		sub);
};
var $elm$core$Dict$fromList = function (assocs) {
	return A3(
		$elm$core$List$foldl,
		F2(
			function (_v0, dict) {
				var key = _v0.a;
				var value = _v0.b;
				return A3($elm$core$Dict$insert, key, value, dict);
			}),
		$elm$core$Dict$empty,
		assocs);
};
var $elm$browser$Browser$Events$Event = F2(
	function (key, event) {
		return {b9: event, bM: key};
	});
var $elm$browser$Browser$Events$spawn = F3(
	function (router, key, _v0) {
		var node = _v0.a;
		var name = _v0.b;
		var actualNode = function () {
			if (!node) {
				return _Browser_doc;
			} else {
				return _Browser_window;
			}
		}();
		return A2(
			$elm$core$Task$map,
			function (value) {
				return _Utils_Tuple2(key, value);
			},
			A3(
				_Browser_on,
				actualNode,
				name,
				function (event) {
					return A2(
						$elm$core$Platform$sendToSelf,
						router,
						A2($elm$browser$Browser$Events$Event, key, event));
				}));
	});
var $elm$core$Dict$union = F2(
	function (t1, t2) {
		return A3($elm$core$Dict$foldl, $elm$core$Dict$insert, t2, t1);
	});
var $elm$browser$Browser$Events$onEffects = F3(
	function (router, subs, state) {
		var stepRight = F3(
			function (key, sub, _v6) {
				var deads = _v6.a;
				var lives = _v6.b;
				var news = _v6.c;
				return _Utils_Tuple3(
					deads,
					lives,
					A2(
						$elm$core$List$cons,
						A3($elm$browser$Browser$Events$spawn, router, key, sub),
						news));
			});
		var stepLeft = F3(
			function (_v4, pid, _v5) {
				var deads = _v5.a;
				var lives = _v5.b;
				var news = _v5.c;
				return _Utils_Tuple3(
					A2($elm$core$List$cons, pid, deads),
					lives,
					news);
			});
		var stepBoth = F4(
			function (key, pid, _v2, _v3) {
				var deads = _v3.a;
				var lives = _v3.b;
				var news = _v3.c;
				return _Utils_Tuple3(
					deads,
					A3($elm$core$Dict$insert, key, pid, lives),
					news);
			});
		var newSubs = A2($elm$core$List$map, $elm$browser$Browser$Events$addKey, subs);
		var _v0 = A6(
			$elm$core$Dict$merge,
			stepLeft,
			stepBoth,
			stepRight,
			state.ct,
			$elm$core$Dict$fromList(newSubs),
			_Utils_Tuple3(_List_Nil, $elm$core$Dict$empty, _List_Nil));
		var deadPids = _v0.a;
		var livePids = _v0.b;
		var makeNewPids = _v0.c;
		return A2(
			$elm$core$Task$andThen,
			function (pids) {
				return $elm$core$Task$succeed(
					A2(
						$elm$browser$Browser$Events$State,
						newSubs,
						A2(
							$elm$core$Dict$union,
							livePids,
							$elm$core$Dict$fromList(pids))));
			},
			A2(
				$elm$core$Task$andThen,
				function (_v1) {
					return $elm$core$Task$sequence(makeNewPids);
				},
				$elm$core$Task$sequence(
					A2($elm$core$List$map, $elm$core$Process$kill, deadPids))));
	});
var $elm$browser$Browser$Events$onSelfMsg = F3(
	function (router, _v0, state) {
		var key = _v0.bM;
		var event = _v0.b9;
		var toMessage = function (_v2) {
			var subKey = _v2.a;
			var _v3 = _v2.b;
			var node = _v3.a;
			var name = _v3.b;
			var decoder = _v3.c;
			return _Utils_eq(subKey, key) ? A2(_Browser_decodeEvent, decoder, event) : $elm$core$Maybe$Nothing;
		};
		var messages = A2($elm$core$List$filterMap, toMessage, state.cL);
		return A2(
			$elm$core$Task$andThen,
			function (_v1) {
				return $elm$core$Task$succeed(state);
			},
			$elm$core$Task$sequence(
				A2(
					$elm$core$List$map,
					$elm$core$Platform$sendToApp(router),
					messages)));
	});
var $elm$browser$Browser$Events$subMap = F2(
	function (func, _v0) {
		var node = _v0.a;
		var name = _v0.b;
		var decoder = _v0.c;
		return A3(
			$elm$browser$Browser$Events$MySub,
			node,
			name,
			A2($elm$json$Json$Decode$map, func, decoder));
	});
_Platform_effectManagers['Browser.Events'] = _Platform_createManager($elm$browser$Browser$Events$init, $elm$browser$Browser$Events$onEffects, $elm$browser$Browser$Events$onSelfMsg, 0, $elm$browser$Browser$Events$subMap);
var $elm$browser$Browser$Events$subscription = _Platform_leaf('Browser.Events');
var $elm$browser$Browser$Events$on = F3(
	function (node, name, decoder) {
		return $elm$browser$Browser$Events$subscription(
			A3($elm$browser$Browser$Events$MySub, node, name, decoder));
	});
var $elm$browser$Browser$Events$Hidden = 1;
var $elm$browser$Browser$Events$Visible = 0;
var $elm$browser$Browser$Events$withHidden = F2(
	function (func, isHidden) {
		return func(
			isHidden ? 1 : 0);
	});
var $elm$browser$Browser$Events$onVisibilityChange = function (func) {
	var info = _Browser_visibilityInfo(0);
	return A3(
		$elm$browser$Browser$Events$on,
		0,
		info.db,
		A2(
			$elm$json$Json$Decode$map,
			$elm$browser$Browser$Events$withHidden(func),
			A2(
				$elm$json$Json$Decode$field,
				'target',
				A2($elm$json$Json$Decode$field, info.dH, $elm$json$Json$Decode$bool))));
};
var $author$project$Pages$App$Tick = {$: 7};
var $author$project$Pages$App$TickSlow = {$: 8};
var $author$project$Logs$Tick = {$: 1};
var $author$project$Logs$subscriptions = function (model) {
	return model.I ? $elm$core$Platform$Sub$none : A2(
		$elm$time$Time$every,
		5000,
		function (_v0) {
			return $author$project$Logs$Tick;
		});
};
var $author$project$Pages$App$subscriptions = function (model) {
	return $elm$core$Platform$Sub$batch(
		_List_fromArray(
			[
				A2(
				$elm$time$Time$every,
				5000,
				function (_v0) {
					return $author$project$Pages$App$Tick;
				}),
				A2(
				$elm$time$Time$every,
				30000,
				function (_v1) {
					return $author$project$Pages$App$TickSlow;
				}),
				function () {
				var _v2 = _Utils_Tuple2(model.K, model.T);
				if ((_v2.a === 2) && (!_v2.b.$)) {
					var _v3 = _v2.a;
					var l = _v2.b.a;
					return A2(
						$elm$core$Platform$Sub$map,
						$author$project$Pages$App$LogsMsg,
						$author$project$Logs$subscriptions(l));
				} else {
					return $elm$core$Platform$Sub$none;
				}
			}()
			]));
};
var $author$project$Pages$Backups$Tick = {$: 2};
var $author$project$Pages$Backups$subscriptions = function (_v0) {
	return A2(
		$elm$time$Time$every,
		30000,
		function (_v1) {
			return $author$project$Pages$Backups$Tick;
		});
};
var $author$project$Pages$Dashboard$TickFast = {$: 4};
var $author$project$Pages$Dashboard$TickHealth = {$: 6};
var $author$project$Pages$Dashboard$TickSlow = {$: 5};
var $author$project$Pages$Dashboard$subscriptions = function (_v0) {
	return $elm$core$Platform$Sub$batch(
		_List_fromArray(
			[
				A2(
				$elm$time$Time$every,
				5000,
				function (_v1) {
					return $author$project$Pages$Dashboard$TickFast;
				}),
				A2(
				$elm$time$Time$every,
				30000,
				function (_v2) {
					return $author$project$Pages$Dashboard$TickSlow;
				}),
				A2(
				$elm$time$Time$every,
				60000,
				function (_v3) {
					return $author$project$Pages$Dashboard$TickHealth;
				})
			]));
};
var $author$project$Pages$Deploy$LogsMsg = function (a) {
	return {$: 5, a: a};
};
var $author$project$Pages$Deploy$Tick = {$: 2};
var $elm$core$Maybe$andThen = F2(
	function (callback, maybeValue) {
		if (!maybeValue.$) {
			var value = maybeValue.a;
			return callback(value);
		} else {
			return $elm$core$Maybe$Nothing;
		}
	});
var $author$project$Page$toMaybe = function (r) {
	if (r.$ === 1) {
		var a = r.a;
		return $elm$core$Maybe$Just(a);
	} else {
		return $elm$core$Maybe$Nothing;
	}
};
var $author$project$Pages$Deploy$current = function (model) {
	return A2(
		$elm$core$Maybe$andThen,
		A2(
			$elm$core$Basics$composeR,
			$elm$core$List$filter(
				function (d) {
					return _Utils_eq(d.S, model.S);
				}),
			$elm$core$List$head),
		$author$project$Page$toMaybe(model.ak));
};
var $author$project$Pages$Deploy$subscriptions = function (model) {
	return $elm$core$Platform$Sub$batch(
		_List_fromArray(
			[
				_Utils_eq(
				A2(
					$elm$core$Maybe$map,
					function ($) {
						return $.bB;
					},
					$author$project$Pages$Deploy$current(model)),
				$elm$core$Maybe$Just('in_progress')) ? A2(
				$elm$time$Time$every,
				3000,
				function (_v0) {
					return $author$project$Pages$Deploy$Tick;
				}) : $elm$core$Platform$Sub$none,
				function () {
				var _v1 = model.T;
				if (!_v1.$) {
					var l = _v1.a;
					return A2(
						$elm$core$Platform$Sub$map,
						$author$project$Pages$Deploy$LogsMsg,
						$author$project$Logs$subscriptions(l));
				} else {
					return $elm$core$Platform$Sub$none;
				}
			}()
			]));
};
var $author$project$Pages$Health$Poll = {$: 9};
var $author$project$Pages$Health$Tick = {$: 1};
var $author$project$Pages$Health$subscriptions = function (model) {
	var _v0 = model.D;
	if (_v0.$ === 2) {
		return A2(
			$elm$time$Time$every,
			4000,
			function (_v1) {
				return $author$project$Pages$Health$Poll;
			});
	} else {
		return A2(
			$elm$time$Time$every,
			60000,
			function (_v2) {
				return $author$project$Pages$Health$Tick;
			});
	}
};
var $author$project$Main$subscriptions = function (model) {
	return $elm$core$Platform$Sub$batch(
		_List_fromArray(
			[
				$elm$browser$Browser$Events$onVisibilityChange($author$project$Main$Visibility),
				A2($elm$time$Time$every, 15000, $author$project$Main$Now),
				function () {
				if (model.bk) {
					var _v0 = model.l;
					switch (_v0.$) {
						case 0:
							var m = _v0.a;
							return A2(
								$elm$core$Platform$Sub$map,
								$author$project$Main$DashboardMsg,
								$author$project$Pages$Dashboard$subscriptions(m));
						case 1:
							var m = _v0.a;
							return A2(
								$elm$core$Platform$Sub$map,
								$author$project$Main$AppMsg,
								$author$project$Pages$App$subscriptions(m));
						case 2:
							var m = _v0.a;
							return A2(
								$elm$core$Platform$Sub$map,
								$author$project$Main$DeployMsg,
								$author$project$Pages$Deploy$subscriptions(m));
						case 3:
							var m = _v0.a;
							return A2(
								$elm$core$Platform$Sub$map,
								$author$project$Main$BackupsMsg,
								$author$project$Pages$Backups$subscriptions(m));
						case 4:
							var m = _v0.a;
							return A2(
								$elm$core$Platform$Sub$map,
								$author$project$Main$HealthMsg,
								$author$project$Pages$Health$subscriptions(m));
						case 5:
							return $elm$core$Platform$Sub$none;
						default:
							return $elm$core$Platform$Sub$none;
					}
				} else {
					return $elm$core$Platform$Sub$none;
				}
			}()
			]));
};
var $author$project$Main$ctxOf = function (model) {
	return {ar: model.ar, Z: model.Z, bv: model.bv, cX: model.cX};
};
var $elm$browser$Browser$Navigation$load = _Browser_load;
var $author$project$Route$key = function (route) {
	switch (route.$) {
		case 0:
			return '/';
		case 1:
			var n = route.a;
			return '/apps/' + n;
		case 2:
			var n = route.a;
			var d = route.b;
			return '/apps/' + (n + ('/deploys/' + d));
		case 3:
			return '/backups';
		case 4:
			return '/health';
		case 5:
			return '/settings';
		default:
			return '404';
	}
};
var $author$project$Pages$App$refresh = function (model) {
	return $elm$core$Platform$Cmd$batch(
		_List_fromArray(
			[
				A2($author$project$Api$appDetail, model.cm, $author$project$Pages$App$GotApp),
				A3($author$project$Api$deploys, model.cm, 20, $author$project$Pages$App$GotDeploys),
				A2($author$project$Api$appMetrics, model.cm, $author$project$Pages$App$GotMetrics),
				(model.K === 4) ? $elm$core$Platform$Cmd$batch(
				_List_fromArray(
					[
						A2($author$project$Api$envVars, model.cm, $author$project$Pages$App$GotEnv),
						A2($author$project$Api$domains, model.cm, $author$project$Pages$App$GotDomains),
						A2($author$project$Api$healthCheck, model.cm, $author$project$Pages$App$GotHealthPath)
					])) : $elm$core$Platform$Cmd$none,
				(model.K === 3) ? A2($author$project$Api$appBackups, model.cm, $author$project$Pages$App$GotBackups) : $elm$core$Platform$Cmd$none
			]));
};
var $author$project$Pages$Health$refresh = function (_v0) {
	return $author$project$Api$serverHealth($author$project$Pages$Health$GotHealth);
};
var $author$project$Main$refresh = function (page) {
	switch (page.$) {
		case 0:
			var m = page.a;
			return A2(
				$elm$core$Platform$Cmd$map,
				$author$project$Main$DashboardMsg,
				$author$project$Pages$Dashboard$refresh(m));
		case 1:
			var m = page.a;
			return A2(
				$elm$core$Platform$Cmd$map,
				$author$project$Main$AppMsg,
				$author$project$Pages$App$refresh(m));
		case 2:
			var m = page.a;
			return A2(
				$elm$core$Platform$Cmd$map,
				$author$project$Main$DeployMsg,
				$author$project$Pages$Deploy$refresh(m));
		case 3:
			var m = page.a;
			return A2(
				$elm$core$Platform$Cmd$map,
				$author$project$Main$BackupsMsg,
				$author$project$Pages$Backups$refresh(m));
		case 4:
			var m = page.a;
			return A2(
				$elm$core$Platform$Cmd$map,
				$author$project$Main$HealthMsg,
				$author$project$Pages$Health$refresh(m));
		case 5:
			var m = page.a;
			return A2(
				$elm$core$Platform$Cmd$map,
				$author$project$Main$SettingsMsg,
				$author$project$Pages$Settings$refresh(m));
		default:
			return $elm$core$Platform$Cmd$none;
	}
};
var $author$project$Main$NoOp = {$: 9};
var $elm$browser$Browser$Dom$setViewport = _Browser_setViewport;
var $author$project$Main$toTop = A2(
	$elm$core$Task$perform,
	function (_v0) {
		return $author$project$Main$NoOp;
	},
	A2($elm$browser$Browser$Dom$setViewport, 0, 0));
var $author$project$Main$switch = F2(
	function (route, model) {
		var cache = A3(
			$elm$core$Dict$insert,
			$author$project$Route$key(model.ac),
			model.l,
			model.a6);
		var _v0 = function () {
			var _v1 = A2(
				$elm$core$Dict$get,
				$author$project$Route$key(route),
				cache);
			if (!_v1.$) {
				var cached = _v1.a;
				var _v2 = _Utils_Tuple2(cached, route);
				if ((_v2.a.$ === 1) && (_v2.b.$ === 1)) {
					var p = _v2.a.a;
					var _v3 = _v2.b;
					var tab = _v3.b;
					var _v4 = A2($author$project$Pages$App$setTab, tab, p);
					var p2 = _v4.a;
					var c = _v4.b;
					return _Utils_Tuple2(
						$author$project$Main$AppP(p2),
						$elm$core$Platform$Cmd$batch(
							_List_fromArray(
								[
									A2($elm$core$Platform$Cmd$map, $author$project$Main$AppMsg, c),
									$author$project$Main$refresh(
									$author$project$Main$AppP(p2))
								])));
				} else {
					return _Utils_Tuple2(
						cached,
						$author$project$Main$refresh(cached));
				}
			} else {
				return $author$project$Main$open(route);
			}
		}();
		var page = _v0.a;
		var cmd = _v0.b;
		return _Utils_Tuple2(
			_Utils_update(
				model,
				{a6: cache, E: false, l: page, ac: route}),
			$elm$core$Platform$Cmd$batch(
				_List_fromArray(
					[cmd, $author$project$Main$toTop])));
	});
var $author$project$Main$navigate = F2(
	function (route, model) {
		var _v0 = _Utils_Tuple2(route, model.l);
		if ((_v0.a.$ === 1) && (_v0.b.$ === 1)) {
			var _v1 = _v0.a;
			var name = _v1.a;
			var tab = _v1.b;
			var p = _v0.b.a;
			if (_Utils_eq(p.cm, name)) {
				var _v2 = A2($author$project$Pages$App$setTab, tab, p);
				var p2 = _v2.a;
				var c = _v2.b;
				return _Utils_Tuple2(
					_Utils_update(
						model,
						{
							l: $author$project$Main$AppP(p2),
							ac: route
						}),
					A2($elm$core$Platform$Cmd$map, $author$project$Main$AppMsg, c));
			} else {
				return A2($author$project$Main$switch, route, model);
			}
		} else {
			return A2($author$project$Main$switch, route, model);
		}
	});
var $elm$core$Basics$not = _Basics_not;
var $elm$json$Json$Encode$object = function (pairs) {
	return _Json_wrap(
		A3(
			$elm$core$List$foldl,
			F2(
				function (_v0, obj) {
					var k = _v0.a;
					var v = _v0.b;
					return A3(_Json_addField, k, v, obj);
				}),
			_Json_emptyObject(0),
			pairs));
};
var $author$project$Main$out = _Platform_outgoingPort('out', $elm$core$Basics$identity);
var $elm$browser$Browser$Navigation$pushUrl = _Browser_pushUrl;
var $elm$browser$Browser$Navigation$replaceUrl = _Browser_replaceUrl;
var $author$project$Page$Bad = 1;
var $author$project$Page$Good = 0;
var $author$project$Api$errorText = function (err) {
	switch (err.$) {
		case 0:
			return 'Signed out';
		case 1:
			var m = err.a;
			return m;
		default:
			var m = err.a;
			return m;
	}
};
var $elm$core$Tuple$mapSecond = F2(
	function (func, _v0) {
		var x = _v0.a;
		var y = _v0.b;
		return _Utils_Tuple2(
			x,
			func(y));
	});
var $elm$json$Json$Encode$string = _Json_wrap;
var $author$project$Main$DismissToast = function (a) {
	return {$: 8, a: a};
};
var $elm$core$Process$sleep = _Process_sleep;
var $author$project$Main$toast = F4(
	function (tone, title, detail, model) {
		var id = model.bD + 1;
		return _Utils_Tuple2(
			_Utils_update(
				model,
				{
					aZ: $elm$core$Maybe$Just(
						{dn: detail, S: id, eE: title, cP: tone}),
					bD: id
				}),
			A2(
				$elm$core$Task$perform,
				function (_v0) {
					return $author$project$Main$DismissToast(id);
				},
				$elm$core$Process$sleep(
					(tone === 1) ? 7000 : 3500)));
	});
var $author$project$Main$handle = F2(
	function (o, model) {
		switch (o.$) {
			case 0:
				return _Utils_Tuple2(model, $elm$core$Platform$Cmd$none);
			case 1:
				var tone = o.a;
				var title = o.b;
				var detail = o.c;
				return A4($author$project$Main$toast, tone, title, detail, model);
			case 2:
				var path = o.a;
				return _Utils_Tuple2(
					_Utils_update(
						model,
						{a6: $elm$core$Dict$empty}),
					A2($elm$browser$Browser$Navigation$pushUrl, model.bM, path));
			case 3:
				var content = o.a;
				var label = o.b;
				return A2(
					$elm$core$Tuple$mapSecond,
					function (c) {
						return $elm$core$Platform$Cmd$batch(
							_List_fromArray(
								[
									c,
									$author$project$Main$out(
									$elm$json$Json$Encode$object(
										_List_fromArray(
											[
												_Utils_Tuple2(
												'kind',
												$elm$json$Json$Encode$string('copy')),
												_Utils_Tuple2(
												'text',
												$elm$json$Json$Encode$string(content))
											])))
								]));
					},
					A4($author$project$Main$toast, 0, label + ' copied', $elm$core$Maybe$Nothing, model));
			case 4:
				if (!o.a.$) {
					var _v1 = o.a;
					return _Utils_Tuple2(
						model,
						$elm$browser$Browser$Navigation$load('/login'));
				} else {
					var e = o.a;
					return A4(
						$author$project$Main$toast,
						1,
						$author$project$Api$errorText(e),
						$elm$core$Maybe$Nothing,
						model);
				}
			default:
				var outs = o.a;
				return A3(
					$elm$core$List$foldl,
					F2(
						function (o2, _v2) {
							var m = _v2.a;
							var c = _v2.b;
							var _v3 = A2($author$project$Main$handle, o2, m);
							var m2 = _v3.a;
							var c2 = _v3.b;
							return _Utils_Tuple2(
								m2,
								$elm$core$Platform$Cmd$batch(
									_List_fromArray(
										[c, c2])));
						}),
					_Utils_Tuple2(model, $elm$core$Platform$Cmd$none),
					outs);
		}
	});
var $author$project$Main$step = F4(
	function (toPage, toMsg, model, _v0) {
		var m = _v0.a;
		var c = _v0.b;
		var o = _v0.c;
		var _v1 = A2(
			$author$project$Main$handle,
			o,
			_Utils_update(
				model,
				{
					l: toPage(m)
				}));
		var model2 = _v1.a;
		var outCmd = _v1.b;
		return _Utils_Tuple2(
			model2,
			$elm$core$Platform$Cmd$batch(
				_List_fromArray(
					[
						A2($elm$core$Platform$Cmd$map, toMsg, c),
						outCmd
					])));
	});
var $elm$url$Url$addPort = F2(
	function (maybePort, starter) {
		if (maybePort.$ === 1) {
			return starter;
		} else {
			var port_ = maybePort.a;
			return starter + (':' + $elm$core$String$fromInt(port_));
		}
	});
var $elm$url$Url$addPrefixed = F3(
	function (prefix, maybeSegment, starter) {
		if (maybeSegment.$ === 1) {
			return starter;
		} else {
			var segment = maybeSegment.a;
			return _Utils_ap(
				starter,
				_Utils_ap(prefix, segment));
		}
	});
var $elm$url$Url$toString = function (url) {
	var http = function () {
		var _v0 = url.ei;
		if (!_v0) {
			return 'http://';
		} else {
			return 'https://';
		}
	}();
	return A3(
		$elm$url$Url$addPrefixed,
		'#',
		url.ca,
		A3(
			$elm$url$Url$addPrefixed,
			'?',
			url.cw,
			_Utils_ap(
				A2(
					$elm$url$Url$addPort,
					url.eh,
					_Utils_ap(http, url.dI)),
				url.cs)));
};
var $author$project$Pages$App$AppDeleted = function (a) {
	return {$: 40, a: a};
};
var $author$project$Page$Batch = function (a) {
	return {$: 5, a: a};
};
var $author$project$Pages$App$Disarm = function (a) {
	return {$: 12, a: a};
};
var $author$project$Pages$App$DomainAdded = F2(
	function (a, b) {
		return {$: 30, a: a, b: b};
	});
var $author$project$Pages$App$DomainRemoved = F2(
	function (a, b) {
		return {$: 32, a: a, b: b};
	});
var $author$project$Pages$App$Done = F2(
	function (a, b) {
		return {$: 14, a: a, b: b};
	});
var $author$project$Pages$App$EnvDeleted = F2(
	function (a, b) {
		return {$: 27, a: a, b: b};
	});
var $author$project$Pages$App$EnvSaved = F2(
	function (a, b) {
		return {$: 25, a: a, b: b};
	});
var $author$project$Page$Go = function (a) {
	return {$: 2, a: a};
};
var $author$project$Pages$App$PathCleared = function (a) {
	return {$: 37, a: a};
};
var $author$project$Pages$App$PathSaved = F2(
	function (a, b) {
		return {$: 35, a: a, b: b};
	});
var $author$project$Page$Quiet = {$: 0};
var $author$project$Pages$App$Redeployed = function (a) {
	return {$: 15, a: a};
};
var $author$project$Pages$App$Restart = 2;
var $author$project$Pages$App$RolledBack = function (a) {
	return {$: 18, a: a};
};
var $author$project$Pages$App$Start = 0;
var $author$project$Pages$App$Stop = 1;
var $author$project$Page$Toast = F3(
	function (a, b, c) {
		return {$: 1, a: a, b: b, c: c};
	});
var $author$project$Api$act = F3(
	function (method, path, body) {
		return A4(
			$author$project$Api$request,
			method,
			path,
			body,
			$author$project$Api$Text(
				function (_v0) {
					return 0;
				}));
	});
var $author$project$Api$addDomain = F2(
	function (name, domain) {
		return A3(
			$author$project$Api$act,
			'POST',
			$author$project$Api$app(name) + '/domains',
			$elm$core$Maybe$Just(
				$elm$json$Json$Encode$object(
					_List_fromArray(
						[
							_Utils_Tuple2(
							'domain',
							$elm$json$Json$Encode$string(domain))
						]))));
	});
var $author$project$Pages$App$delayedTick = A2(
	$elm$core$Task$perform,
	function (_v0) {
		return $author$project$Pages$App$Tick;
	},
	$elm$core$Process$sleep(1200));
var $author$project$Api$deleteApp = function (name) {
	return A3(
		$author$project$Api$act,
		'DELETE',
		$author$project$Api$app(name),
		$elm$core$Maybe$Nothing);
};
var $elm$json$Json$Encode$bool = _Json_wrap;
var $author$project$Api$deleteEnv = F2(
	function (name, key) {
		return A3(
			$author$project$Api$act,
			'POST',
			$author$project$Api$app(name) + '/env',
			$elm$core$Maybe$Just(
				$elm$json$Json$Encode$object(
					_List_fromArray(
						[
							_Utils_Tuple2(
							'key',
							$elm$json$Json$Encode$string(key)),
							_Utils_Tuple2(
							'value',
							$elm$json$Json$Encode$string('')),
							_Utils_Tuple2(
							'delete',
							$elm$json$Json$Encode$bool(true))
						]))));
	});
var $author$project$Page$Failed = function (a) {
	return {$: 4, a: a};
};
var $author$project$Page$fail = F2(
	function (doing, err) {
		if (!err.$) {
			return $author$project$Page$Failed(err);
		} else {
			return A3(
				$author$project$Page$Toast,
				1,
				doing,
				$elm$core$Maybe$Just(
					$author$project$Api$errorText(err)));
		}
	});
var $author$project$Page$Broken = function (a) {
	return {$: 2, a: a};
};
var $author$project$Page$Got = function (a) {
	return {$: 1, a: a};
};
var $author$project$Page$fromResult = function (r) {
	if (!r.$) {
		var a = r.a;
		return $author$project$Page$Got(a);
	} else {
		var e = r.a;
		return $author$project$Page$Broken(e);
	}
};
var $elm$core$Set$insert = F2(
	function (key, _v0) {
		var dict = _v0;
		return A3($elm$core$Dict$insert, key, 0, dict);
	});
var $author$project$Page$loaded = F2(
	function (old, r) {
		var _v0 = _Utils_Tuple2(r, old);
		if (!_v0.a.$) {
			var a = _v0.a.a;
			return _Utils_Tuple2(
				$author$project$Page$Got(a),
				$author$project$Page$Quiet);
		} else {
			if (!_v0.a.a.$) {
				var _v1 = _v0.a.a;
				return _Utils_Tuple2(
					old,
					$author$project$Page$Failed($author$project$Api$Unauthorized));
			} else {
				if (_v0.b.$ === 1) {
					var a = _v0.b.a;
					return _Utils_Tuple2(
						$author$project$Page$Got(a),
						$author$project$Page$Quiet);
				} else {
					var e = _v0.a.a;
					return _Utils_Tuple2(
						$author$project$Page$Broken(e),
						$author$project$Page$Quiet);
				}
			}
		}
	});
var $author$project$Pages$App$loaded = F3(
	function (old, r, set) {
		var _v0 = A2($author$project$Page$loaded, old, r);
		var v = _v0.a;
		var out = _v0.b;
		return _Utils_Tuple3(
			set(v),
			$elm$core$Platform$Cmd$none,
			out);
	});
var $elm$core$Dict$member = F2(
	function (key, dict) {
		var _v0 = A2($elm$core$Dict$get, key, dict);
		if (!_v0.$) {
			return true;
		} else {
			return false;
		}
	});
var $elm$core$Set$member = F2(
	function (key, _v0) {
		var dict = _v0;
		return A2($elm$core$Dict$member, key, dict);
	});
var $author$project$Pages$App$past = function (a) {
	switch (a) {
		case 0:
			return 'started';
		case 1:
			return 'stopped';
		case 2:
			return 'restarted';
		default:
			return 'redeployed';
	}
};
var $author$project$Api$DeployResult = F3(
	function (status, deployId, error) {
		return {dm: deployId, b8: error, bB: status};
	});
var $author$project$Api$deployResultDecoder = A4(
	$elm$json$Json$Decode$map3,
	$author$project$Api$DeployResult,
	A2($elm$json$Json$Decode$field, 'status', $elm$json$Json$Decode$string),
	$elm$json$Json$Decode$oneOf(
		_List_fromArray(
			[
				A2($elm$json$Json$Decode$field, 'deploy_id', $elm$json$Json$Decode$string),
				$elm$json$Json$Decode$succeed('')
			])),
	A2($author$project$Api$opt, 'error', $elm$json$Json$Decode$string));
var $author$project$Api$redeploy = F2(
	function (name, image) {
		return A4(
			$author$project$Api$request,
			'POST',
			$author$project$Api$app(name) + '/deploy',
			$elm$core$Maybe$Just(
				$elm$json$Json$Encode$object(
					_List_fromArray(
						[
							_Utils_Tuple2(
							'image',
							$elm$json$Json$Encode$string(image))
						]))),
			$author$project$Api$Json($author$project$Api$deployResultDecoder));
	});
var $elm$core$Set$remove = F2(
	function (key, _v0) {
		var dict = _v0;
		return A2($elm$core$Dict$remove, key, dict);
	});
var $author$project$Api$removeDomain = F2(
	function (name, domain) {
		return A3(
			$author$project$Api$act,
			'DELETE',
			$author$project$Api$app(name) + '/domains',
			$elm$core$Maybe$Just(
				$elm$json$Json$Encode$object(
					_List_fromArray(
						[
							_Utils_Tuple2(
							'domain',
							$elm$json$Json$Encode$string(domain))
						]))));
	});
var $author$project$Api$restartApp = function (name) {
	return A3(
		$author$project$Api$act,
		'POST',
		$author$project$Api$app(name) + '/restart',
		$elm$core$Maybe$Nothing);
};
var $author$project$Api$RollbackReport = F3(
	function (restoredDate, safetyDate, started) {
		return {ep: restoredDate, et: safetyDate, ew: started};
	});
var $author$project$Api$rollbackDecoder = A4(
	$elm$json$Json$Decode$map3,
	$author$project$Api$RollbackReport,
	A2($elm$json$Json$Decode$field, 'restored_date', $elm$json$Json$Decode$string),
	A2($author$project$Api$opt, 'safety_backup_date', $elm$json$Json$Decode$string),
	$elm$json$Json$Decode$oneOf(
		_List_fromArray(
			[
				A2($elm$json$Json$Decode$field, 'started', $elm$json$Json$Decode$bool),
				$elm$json$Json$Decode$succeed(true)
			])));
var $author$project$Api$rollback = F2(
	function (name, date) {
		return A4(
			$author$project$Api$request,
			'POST',
			$author$project$Api$app(name) + '/rollback',
			$elm$core$Maybe$Just(
				$elm$json$Json$Encode$object(
					_List_fromArray(
						[
							_Utils_Tuple2(
							'date',
							$elm$json$Json$Encode$string(date))
						]))),
			$author$project$Api$Json($author$project$Api$rollbackDecoder));
	});
var $author$project$Api$setEnv = F3(
	function (name, key, value) {
		return A3(
			$author$project$Api$act,
			'POST',
			$author$project$Api$app(name) + '/env',
			$elm$core$Maybe$Just(
				$elm$json$Json$Encode$object(
					_List_fromArray(
						[
							_Utils_Tuple2(
							'key',
							$elm$json$Json$Encode$string(key)),
							_Utils_Tuple2(
							'value',
							$elm$json$Json$Encode$string(value))
						]))));
	});
var $author$project$Api$setHealthCheck = F2(
	function (name, path) {
		return A3(
			$author$project$Api$act,
			'POST',
			$author$project$Api$app(name) + '/health-check',
			$elm$core$Maybe$Just(
				$elm$json$Json$Encode$object(
					_List_fromArray(
						[
							_Utils_Tuple2(
							'path',
							$elm$json$Json$Encode$string(path))
						]))));
	});
var $author$project$Api$startApp = function (name) {
	return A3(
		$author$project$Api$act,
		'POST',
		$author$project$Api$app(name) + '/start',
		$elm$core$Maybe$Nothing);
};
var $author$project$Api$stopApp = function (name) {
	return A3(
		$author$project$Api$act,
		'POST',
		$author$project$Api$app(name) + '/stop',
		$elm$core$Maybe$Nothing);
};
var $author$project$Pages$App$unauthorized = function (r) {
	if ((r.$ === 1) && (!r.a.$)) {
		var _v1 = r.a;
		return $author$project$Page$Failed($author$project$Api$Unauthorized);
	} else {
		return $author$project$Page$Quiet;
	}
};
var $author$project$Api$unsetHealthCheck = function (name) {
	return A3(
		$author$project$Api$act,
		'DELETE',
		$author$project$Api$app(name) + '/health-check',
		$elm$core$Maybe$Nothing);
};
var $author$project$Page$Copy = F2(
	function (a, b) {
		return {$: 3, a: a, b: b};
	});
var $elm$core$String$lines = _String_lines;
var $elm$core$String$toLower = _String_toLower;
var $author$project$Logs$shown = function (model) {
	var needle = $elm$core$String$toLower(
		$elm$core$String$trim(model.aL));
	var all = A2(
		$elm$core$Maybe$withDefault,
		'',
		$author$project$Page$toMaybe(model.dZ));
	return (needle === '') ? all : A2(
		$elm$core$String$join,
		'\n',
		A2(
			$elm$core$List$filter,
			function (l) {
				return A2(
					$elm$core$String$contains,
					needle,
					$elm$core$String$toLower(l));
			},
			$elm$core$String$lines(all)));
};
var $elm$file$File$Download$string = F3(
	function (name, mime, content) {
		return A2(
			$elm$core$Task$perform,
			$elm$core$Basics$never,
			A3(_File_download, name, mime, content));
	});
var $author$project$Logs$NoOp = {$: 11};
var $elm$core$Task$onError = _Scheduler_onError;
var $elm$core$Task$attempt = F2(
	function (resultToMessage, task) {
		return $elm$core$Task$command(
			A2(
				$elm$core$Task$onError,
				A2(
					$elm$core$Basics$composeL,
					A2($elm$core$Basics$composeL, $elm$core$Task$succeed, resultToMessage),
					$elm$core$Result$Err),
				A2(
					$elm$core$Task$andThen,
					A2(
						$elm$core$Basics$composeL,
						A2($elm$core$Basics$composeL, $elm$core$Task$succeed, resultToMessage),
						$elm$core$Result$Ok),
					task)));
	});
var $author$project$Logs$logId = function (model) {
	return 'log-' + model.af;
};
var $elm$browser$Browser$Dom$setViewportOf = _Browser_setViewportOf;
var $author$project$Logs$toBottom = function (model) {
	return A2(
		$elm$core$Task$attempt,
		function (_v1) {
			return $author$project$Logs$NoOp;
		},
		A2(
			$elm$core$Task$andThen,
			function (_v0) {
				return A3(
					$elm$browser$Browser$Dom$setViewportOf,
					$author$project$Logs$logId(model),
					0,
					1.0e9);
			},
			$elm$core$Process$sleep(30)));
};
var $author$project$Logs$update = F2(
	function (msg, model) {
		switch (msg.$) {
			case 0:
				var r = msg.a;
				var _v1 = A2($author$project$Page$loaded, model.dZ, r);
				var log = _v1.a;
				var out = _v1.b;
				var m = _Utils_update(
					model,
					{Q: false, dZ: log});
				return _Utils_Tuple3(
					m,
					m.aR ? $author$project$Logs$toBottom(m) : $elm$core$Platform$Cmd$none,
					out);
			case 1:
				return model.Q ? _Utils_Tuple3(model, $elm$core$Platform$Cmd$none, $author$project$Page$Quiet) : _Utils_Tuple3(
					_Utils_update(
						model,
						{Q: true}),
					A3($author$project$Api$logs, model.af, model.aP, $author$project$Logs$GotLog),
					$author$project$Page$Quiet);
			case 2:
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{Q: true}),
					A3($author$project$Api$logs, model.af, model.aP, $author$project$Logs$GotLog),
					$author$project$Page$Quiet);
			case 3:
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{I: !model.I}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 4:
				var s = msg.a;
				var n = A2(
					$elm$core$Maybe$withDefault,
					300,
					$elm$core$String$toInt(s));
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{Q: true, aP: n}),
					A3($author$project$Api$logs, model.af, n, $author$project$Logs$GotLog),
					$author$project$Page$Quiet);
			case 5:
				var s = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{aL: s}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 6:
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{a1: !model.a1}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 7:
				return _Utils_Tuple3(
					model,
					$elm$core$Platform$Cmd$none,
					A2(
						$author$project$Page$Copy,
						$author$project$Logs$shown(model),
						'Logs'));
			case 8:
				return _Utils_Tuple3(
					model,
					A3(
						$elm$file$File$Download$string,
						model.af + '-logs.txt',
						'text/plain',
						$author$project$Logs$shown(model)),
					$author$project$Page$Quiet);
			case 9:
				var atBottom = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{aR: atBottom}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 10:
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{aR: true}),
					$author$project$Logs$toBottom(model),
					$author$project$Page$Quiet);
			default:
				return _Utils_Tuple3(model, $elm$core$Platform$Cmd$none, $author$project$Page$Quiet);
		}
	});
var $author$project$Pages$App$verb = function (a) {
	switch (a) {
		case 0:
			return 'start';
		case 1:
			return 'stop';
		case 2:
			return 'restart';
		default:
			return 'redeploy';
	}
};
var $author$project$Pages$App$update = F3(
	function (_v0, msg, model) {
		switch (msg.$) {
			case 0:
				var r = msg.a;
				return A3(
					$author$project$Pages$App$loaded,
					model.af,
					r,
					function (v) {
						return _Utils_update(
							model,
							{af: v});
					});
			case 1:
				var r = msg.a;
				return A3(
					$author$project$Pages$App$loaded,
					model.ak,
					r,
					function (v) {
						return _Utils_update(
							model,
							{ak: v});
					});
			case 2:
				var r = msg.a;
				return A3(
					$author$project$Pages$App$loaded,
					model.aQ,
					r,
					function (v) {
						return _Utils_update(
							model,
							{aQ: v});
					});
			case 3:
				var r = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{
							a5: $author$project$Page$fromResult(r)
						}),
					$elm$core$Platform$Cmd$none,
					$author$project$Pages$App$unauthorized(r));
			case 4:
				var r = msg.a;
				return A3(
					$author$project$Pages$App$loaded,
					model.aJ,
					r,
					function (v) {
						return _Utils_update(
							model,
							{aJ: v});
					});
			case 5:
				var r = msg.a;
				return A3(
					$author$project$Pages$App$loaded,
					model.a9,
					r,
					function (v) {
						return _Utils_update(
							model,
							{a9: v});
					});
			case 6:
				var r = msg.a;
				return A3(
					$author$project$Pages$App$loaded,
					model.aN,
					r,
					function (v) {
						return _Utils_update(
							model,
							{aN: v});
					});
			case 7:
				return _Utils_Tuple3(
					model,
					$elm$core$Platform$Cmd$batch(
						_List_fromArray(
							[
								A2($author$project$Api$appDetail, model.cm, $author$project$Pages$App$GotApp),
								A3($author$project$Api$deploys, model.cm, 20, $author$project$Pages$App$GotDeploys)
							])),
					$author$project$Page$Quiet);
			case 8:
				return _Utils_Tuple3(
					model,
					A2($author$project$Api$appMetrics, model.cm, $author$project$Pages$App$GotMetrics),
					$author$project$Page$Quiet);
			case 41:
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{af: $author$project$Page$Loading}),
					$author$project$Pages$App$refresh(model),
					$author$project$Page$Quiet);
			case 9:
				var h = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{cf: h}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 10:
				var lm = msg.a;
				var _v2 = model.T;
				if (!_v2.$) {
					var l = _v2.a;
					var _v3 = A2($author$project$Logs$update, lm, l);
					var l2 = _v3.a;
					var c = _v3.b;
					var out = _v3.c;
					return _Utils_Tuple3(
						_Utils_update(
							model,
							{
								T: $elm$core$Maybe$Just(l2)
							}),
						A2($elm$core$Platform$Cmd$map, $author$project$Pages$App$LogsMsg, c),
						out);
				} else {
					return _Utils_Tuple3(model, $elm$core$Platform$Cmd$none, $author$project$Page$Quiet);
				}
			case 11:
				var a = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{g: a}),
					function () {
						if (!a.$) {
							var k = a.a;
							return A2(
								$elm$core$Task$perform,
								function (_v5) {
									return $author$project$Pages$App$Disarm(k);
								},
								$elm$core$Process$sleep(4000));
						} else {
							return $elm$core$Platform$Cmd$none;
						}
					}(),
					$author$project$Page$Quiet);
			case 12:
				var k = msg.a;
				return _Utils_Tuple3(
					_Utils_eq(
						model.g,
						$elm$core$Maybe$Just(k)) ? _Utils_update(
						model,
						{g: $elm$core$Maybe$Nothing}) : model,
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 13:
				var action = msg.a;
				var m = _Utils_update(
					model,
					{
						g: $elm$core$Maybe$Nothing,
						m: $elm$core$Maybe$Just(action)
					});
				switch (action) {
					case 0:
						return _Utils_Tuple3(
							m,
							A2(
								$author$project$Api$startApp,
								model.cm,
								$author$project$Pages$App$Done(0)),
							$author$project$Page$Quiet);
					case 1:
						return _Utils_Tuple3(
							m,
							A2(
								$author$project$Api$stopApp,
								model.cm,
								$author$project$Pages$App$Done(1)),
							$author$project$Page$Quiet);
					case 2:
						return _Utils_Tuple3(
							m,
							A2(
								$author$project$Api$restartApp,
								model.cm,
								$author$project$Pages$App$Done(2)),
							$author$project$Page$Quiet);
					default:
						var _v7 = A2(
							$elm$core$Maybe$andThen,
							function ($) {
								return $.cg;
							},
							$author$project$Page$toMaybe(model.af));
						if (!_v7.$) {
							var image = _v7.a;
							return _Utils_Tuple3(
								m,
								$elm$core$Platform$Cmd$batch(
									_List_fromArray(
										[
											A3($author$project$Api$redeploy, model.cm, image, $author$project$Pages$App$Redeployed),
											$author$project$Pages$App$delayedTick
										])),
								$author$project$Page$Quiet);
						} else {
							return _Utils_Tuple3(
								model,
								$elm$core$Platform$Cmd$none,
								A3(
									$author$project$Page$Toast,
									1,
									'Nothing to redeploy yet',
									$elm$core$Maybe$Just('Push to the app\'s repo first.')));
						}
				}
			case 14:
				var action = msg.a;
				var r = msg.b;
				var m = _Utils_update(
					model,
					{m: $elm$core$Maybe$Nothing});
				var again = $elm$core$Platform$Cmd$batch(
					_List_fromArray(
						[
							A2($author$project$Api$appDetail, model.cm, $author$project$Pages$App$GotApp),
							A3($author$project$Api$deploys, model.cm, 20, $author$project$Pages$App$GotDeploys)
						]));
				if (!r.$) {
					return _Utils_Tuple3(
						m,
						again,
						A3(
							$author$project$Page$Toast,
							0,
							model.cm + (' ' + $author$project$Pages$App$past(action)),
							$elm$core$Maybe$Nothing));
				} else {
					var e = r.a;
					return _Utils_Tuple3(
						m,
						again,
						A2(
							$author$project$Page$fail,
							'Couldn\'t ' + ($author$project$Pages$App$verb(action) + (' ' + model.cm)),
							e));
				}
			case 15:
				var r = msg.a;
				var m = _Utils_update(
					model,
					{m: $elm$core$Maybe$Nothing});
				var again = $elm$core$Platform$Cmd$batch(
					_List_fromArray(
						[
							A2($author$project$Api$appDetail, model.cm, $author$project$Pages$App$GotApp),
							A3($author$project$Api$deploys, model.cm, 20, $author$project$Pages$App$GotDeploys)
						]));
				if (!r.$) {
					var res = r.a;
					return (res.bB === 'succeeded') ? _Utils_Tuple3(
						m,
						again,
						A3($author$project$Page$Toast, 0, model.cm + ' redeployed', $elm$core$Maybe$Nothing)) : _Utils_Tuple3(
						m,
						again,
						A3(
							$author$project$Page$Toast,
							1,
							'Redeploy failed',
							$elm$core$Maybe$Just(
								A2($elm$core$Maybe$withDefault, res.bB, res.b8))));
				} else {
					var e = r.a;
					return _Utils_Tuple3(
						m,
						again,
						A2($author$project$Page$fail, 'Redeploy failed', e));
				}
			case 16:
				var d = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{a7: d}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 17:
				var date = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{ab: true}),
					A3($author$project$Api$rollback, model.cm, date, $author$project$Pages$App$RolledBack),
					$author$project$Page$Quiet);
			case 18:
				var r = msg.a;
				var m = _Utils_update(
					model,
					{ab: false});
				if (!r.$) {
					var rep = r.a;
					return _Utils_Tuple3(
						_Utils_update(
							m,
							{a7: $elm$core$Maybe$Nothing}),
						$elm$core$Platform$Cmd$batch(
							_List_fromArray(
								[
									A2($author$project$Api$appBackups, model.cm, $author$project$Pages$App$GotBackups),
									A2($author$project$Api$appDetail, model.cm, $author$project$Pages$App$GotApp)
								])),
						A3(
							$author$project$Page$Toast,
							0,
							model.cm + (' rolled back to ' + rep.ep),
							function () {
								var _v11 = rep.et;
								if (!_v11.$) {
									var d = _v11.a;
									return $elm$core$Maybe$Just('The data from before is saved as the ' + (d + ' backup.'));
								} else {
									return rep.ew ? $elm$core$Maybe$Nothing : $elm$core$Maybe$Just('The app is stopped. Start it to use the restored data.');
								}
							}()));
				} else {
					var e = r.a;
					return _Utils_Tuple3(
						m,
						$elm$core$Platform$Cmd$none,
						A2($author$project$Page$fail, 'Rollback failed', e));
				}
			case 19:
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{a5: $author$project$Page$Loading}),
					A2($author$project$Api$appBackups, model.cm, $author$project$Pages$App$GotBackups),
					$author$project$Page$Quiet);
			case 20:
				var k = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{
							az: A2($elm$core$Set$member, k, model.az) ? A2($elm$core$Set$remove, k, model.az) : A2($elm$core$Set$insert, k, model.az)
						}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 21:
				var b = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{ae: b, W: '', av: ''}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 22:
				var s = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{W: s}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 23:
				var s = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{av: s}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 24:
				var k = $elm$core$String$trim(model.W);
				return (k === '') ? _Utils_Tuple3(model, $elm$core$Platform$Cmd$none, $author$project$Page$Quiet) : _Utils_Tuple3(
					_Utils_update(
						model,
						{aB: true}),
					A4(
						$author$project$Api$setEnv,
						model.cm,
						k,
						model.av,
						$author$project$Pages$App$EnvSaved(k)),
					$author$project$Page$Quiet);
			case 25:
				var k = msg.a;
				var r = msg.b;
				if (!r.$) {
					return _Utils_Tuple3(
						_Utils_update(
							model,
							{ae: false, W: '', av: '', aB: false}),
						A2($author$project$Api$envVars, model.cm, $author$project$Pages$App$GotEnv),
						A3(
							$author$project$Page$Toast,
							0,
							'Saved ' + k,
							$elm$core$Maybe$Just('Applies on the next start, restart or redeploy.')));
				} else {
					var e = r.a;
					return _Utils_Tuple3(
						_Utils_update(
							model,
							{aB: false}),
						$elm$core$Platform$Cmd$none,
						A2($author$project$Page$fail, 'Couldn\'t save variable', e));
				}
			case 26:
				var k = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{g: $elm$core$Maybe$Nothing}),
					A3(
						$author$project$Api$deleteEnv,
						model.cm,
						k,
						$author$project$Pages$App$EnvDeleted(k)),
					$author$project$Page$Quiet);
			case 27:
				var k = msg.a;
				var r = msg.b;
				if (!r.$) {
					return _Utils_Tuple3(
						model,
						A2($author$project$Api$envVars, model.cm, $author$project$Pages$App$GotEnv),
						A3($author$project$Page$Toast, 0, 'Deleted ' + k, $elm$core$Maybe$Nothing));
				} else {
					var e = r.a;
					return _Utils_Tuple3(
						model,
						$elm$core$Platform$Cmd$none,
						A2($author$project$Page$fail, 'Couldn\'t delete variable', e));
				}
			case 28:
				var s = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{at: s}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 29:
				var d = $elm$core$String$trim(model.at);
				return (d === '') ? _Utils_Tuple3(model, $elm$core$Platform$Cmd$none, $author$project$Page$Quiet) : _Utils_Tuple3(
					_Utils_update(
						model,
						{aA: true}),
					A3(
						$author$project$Api$addDomain,
						model.cm,
						d,
						$author$project$Pages$App$DomainAdded(d)),
					$author$project$Page$Quiet);
			case 30:
				var d = msg.a;
				var r = msg.b;
				if (!r.$) {
					return _Utils_Tuple3(
						_Utils_update(
							model,
							{at: '', aA: false}),
						$elm$core$Platform$Cmd$batch(
							_List_fromArray(
								[
									A2($author$project$Api$domains, model.cm, $author$project$Pages$App$GotDomains),
									A2($author$project$Api$appDetail, model.cm, $author$project$Pages$App$GotApp)
								])),
						A3(
							$author$project$Page$Toast,
							0,
							'Added ' + d,
							$elm$core$Maybe$Just('Caddy issues its certificate on the first request.')));
				} else {
					var e = r.a;
					return _Utils_Tuple3(
						_Utils_update(
							model,
							{aA: false}),
						$elm$core$Platform$Cmd$none,
						A2($author$project$Page$fail, 'Couldn\'t add domain', e));
				}
			case 31:
				var d = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{g: $elm$core$Maybe$Nothing}),
					A3(
						$author$project$Api$removeDomain,
						model.cm,
						d,
						$author$project$Pages$App$DomainRemoved(d)),
					$author$project$Page$Quiet);
			case 32:
				var d = msg.a;
				var r = msg.b;
				if (!r.$) {
					return _Utils_Tuple3(
						model,
						$elm$core$Platform$Cmd$batch(
							_List_fromArray(
								[
									A2($author$project$Api$domains, model.cm, $author$project$Pages$App$GotDomains),
									A2($author$project$Api$appDetail, model.cm, $author$project$Pages$App$GotApp)
								])),
						A3($author$project$Page$Toast, 0, 'Removed ' + d, $elm$core$Maybe$Nothing));
				} else {
					var e = r.a;
					return _Utils_Tuple3(
						model,
						$elm$core$Platform$Cmd$none,
						A2($author$project$Page$fail, 'Couldn\'t remove domain', e));
				}
			case 33:
				var s = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{al: s}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 34:
				var p = $elm$core$String$trim(model.al);
				return (p === '') ? _Utils_Tuple3(model, $elm$core$Platform$Cmd$none, $author$project$Page$Quiet) : _Utils_Tuple3(
					_Utils_update(
						model,
						{aC: true}),
					A3(
						$author$project$Api$setHealthCheck,
						model.cm,
						p,
						$author$project$Pages$App$PathSaved(p)),
					$author$project$Page$Quiet);
			case 35:
				var p = msg.a;
				var r = msg.b;
				if (!r.$) {
					return _Utils_Tuple3(
						_Utils_update(
							model,
							{al: '', aC: false}),
						A2($author$project$Api$healthCheck, model.cm, $author$project$Pages$App$GotHealthPath),
						A3($author$project$Page$Toast, 0, 'Health check set to ' + p, $elm$core$Maybe$Nothing));
				} else {
					var e = r.a;
					return _Utils_Tuple3(
						_Utils_update(
							model,
							{aC: false}),
						$elm$core$Platform$Cmd$none,
						A2($author$project$Page$fail, 'Couldn\'t set health check', e));
				}
			case 36:
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{g: $elm$core$Maybe$Nothing}),
					A2($author$project$Api$unsetHealthCheck, model.cm, $author$project$Pages$App$PathCleared),
					$author$project$Page$Quiet);
			case 37:
				var r = msg.a;
				if (!r.$) {
					return _Utils_Tuple3(
						model,
						A2($author$project$Api$healthCheck, model.cm, $author$project$Pages$App$GotHealthPath),
						A3($author$project$Page$Toast, 0, 'Health check cleared', $elm$core$Maybe$Nothing));
				} else {
					var e = r.a;
					return _Utils_Tuple3(
						model,
						$elm$core$Platform$Cmd$none,
						A2($author$project$Page$fail, 'Couldn\'t clear health check', e));
				}
			case 38:
				var s = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{a_: s}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 39:
				return _Utils_eq(model.a_, model.cm) ? _Utils_Tuple3(
					_Utils_update(
						model,
						{aj: true}),
					A2($author$project$Api$deleteApp, model.cm, $author$project$Pages$App$AppDeleted),
					$author$project$Page$Quiet) : _Utils_Tuple3(model, $elm$core$Platform$Cmd$none, $author$project$Page$Quiet);
			default:
				var r = msg.a;
				if (!r.$) {
					return _Utils_Tuple3(
						_Utils_update(
							model,
							{aj: false}),
						$elm$core$Platform$Cmd$none,
						$author$project$Page$Batch(
							_List_fromArray(
								[
									$author$project$Page$Go('/'),
									A3($author$project$Page$Toast, 0, model.cm + ' deleted', $elm$core$Maybe$Nothing)
								])));
				} else {
					var e = r.a;
					return _Utils_Tuple3(
						_Utils_update(
							model,
							{aj: false}),
						$elm$core$Platform$Cmd$none,
						A2($author$project$Page$fail, 'Couldn\'t delete ' + model.cm, e));
				}
		}
	});
var $author$project$Pages$Backups$Ran = function (a) {
	return {$: 4, a: a};
};
var $elm$core$List$isEmpty = function (xs) {
	if (!xs.b) {
		return true;
	} else {
		return false;
	}
};
var $author$project$Format$plural = F3(
	function (n, one, many) {
		return $elm$core$String$fromInt(n) + (' ' + ((n === 1) ? one : many));
	});
var $author$project$Api$runBackup = A4(
	$author$project$Api$request,
	'POST',
	'/backups/run',
	$elm$core$Maybe$Nothing,
	$author$project$Api$Json($author$project$Api$reportDecoder));
var $author$project$Pages$Backups$update = F3(
	function (_v0, msg, model) {
		switch (msg.$) {
			case 0:
				var r = msg.a;
				var _v2 = A2($author$project$Page$loaded, model.aG, r);
				var v = _v2.a;
				var out = _v2.b;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{aG: v}),
					$elm$core$Platform$Cmd$none,
					out);
			case 1:
				var r = msg.a;
				var _v3 = A2($author$project$Page$loaded, model.bB, r);
				var v = _v3.a;
				var out = _v3.b;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{bB: v}),
					$elm$core$Platform$Cmd$none,
					out);
			case 2:
				return _Utils_Tuple3(
					model,
					$author$project$Pages$Backups$refresh(model),
					$author$project$Page$Quiet);
			case 6:
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{aG: $author$project$Page$Loading}),
					$author$project$Pages$Backups$refresh(model),
					$author$project$Page$Quiet);
			case 5:
				var a = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{af: a}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 3:
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{aS: true}),
					$author$project$Api$runBackup($author$project$Pages$Backups$Ran),
					$author$project$Page$Quiet);
			default:
				var r = msg.a;
				var m = _Utils_update(
					model,
					{aS: false});
				if (!r.$) {
					var rep = r.a;
					return _Utils_Tuple3(
						m,
						$author$project$Pages$Backups$refresh(m),
						$elm$core$List$isEmpty(rep.dC) ? A3(
							$author$project$Page$Toast,
							0,
							'Backup finished: ' + A3(
								$author$project$Format$plural,
								$elm$core$List$length(rep.ez),
								'app',
								'apps'),
							$elm$core$Maybe$Nothing) : A3(
							$author$project$Page$Toast,
							1,
							'Backup finished with ' + A3(
								$author$project$Format$plural,
								$elm$core$List$length(rep.dC),
								'failure',
								'failures'),
							$elm$core$Maybe$Just(
								A2(
									$elm$core$String$join,
									', ',
									A2($elm$core$List$map, $elm$core$Tuple$first, rep.dC)))));
				} else {
					var e = r.a;
					return _Utils_Tuple3(
						m,
						$elm$core$Platform$Cmd$none,
						A2($author$project$Page$fail, 'Backup failed', e));
				}
		}
	});
var $author$project$Pages$Dashboard$Disarm = function (a) {
	return {$: 10, a: a};
};
var $author$project$Pages$Dashboard$Done = F3(
	function (a, b, c) {
		return {$: 12, a: a, b: b, c: c};
	});
var $author$project$Pages$Dashboard$past = function (a) {
	switch (a) {
		case 0:
			return 'started';
		case 1:
			return 'stopped';
		default:
			return 'restarted';
	}
};
var $author$project$Pages$Dashboard$verb = function (a) {
	switch (a) {
		case 0:
			return 'start';
		case 1:
			return 'stop';
		default:
			return 'restart';
	}
};
var $author$project$Pages$Dashboard$update = F3(
	function (_v0, msg, model) {
		switch (msg.$) {
			case 0:
				var r = msg.a;
				var _v2 = A2($author$project$Page$loaded, model.O, r);
				var apps = _v2.a;
				var out = _v2.b;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{O: apps}),
					$elm$core$Platform$Cmd$none,
					out);
			case 1:
				var r = msg.a;
				var _v3 = A2($author$project$Page$loaded, model.bB, r);
				var v = _v3.a;
				var out = _v3.b;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{bB: v}),
					$elm$core$Platform$Cmd$none,
					out);
			case 2:
				var r = msg.a;
				var _v4 = A2($author$project$Page$loaded, model.ba, r);
				var v = _v4.a;
				var out = _v4.b;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{ba: v}),
					$elm$core$Platform$Cmd$none,
					out);
			case 3:
				var r = msg.a;
				var _v5 = A2($author$project$Page$loaded, model.aQ, r);
				var v = _v5.a;
				var out = _v5.b;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{aQ: v}),
					$elm$core$Platform$Cmd$none,
					out);
			case 4:
				return _Utils_Tuple3(
					model,
					$author$project$Api$appsSummary($author$project$Pages$Dashboard$GotApps),
					$author$project$Page$Quiet);
			case 5:
				return _Utils_Tuple3(
					model,
					$elm$core$Platform$Cmd$batch(
						_List_fromArray(
							[
								$author$project$Api$backupStatus($author$project$Pages$Dashboard$GotStatus),
								$author$project$Api$serverMetrics($author$project$Pages$Dashboard$GotMetrics)
							])),
					$author$project$Page$Quiet);
			case 6:
				return _Utils_Tuple3(
					model,
					$author$project$Api$serverHealth($author$project$Pages$Dashboard$GotHealth),
					$author$project$Page$Quiet);
			case 13:
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{O: $author$project$Page$Loading}),
					$author$project$Api$appsSummary($author$project$Pages$Dashboard$GotApps),
					$author$project$Page$Quiet);
			case 7:
				var s = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{aL: s}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 8:
				var h = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{cf: h}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 9:
				var a = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{g: a}),
					function () {
						if (!a.$) {
							var k = a.a;
							return A2(
								$elm$core$Task$perform,
								function (_v7) {
									return $author$project$Pages$Dashboard$Disarm(k);
								},
								$elm$core$Process$sleep(4000));
						} else {
							return $elm$core$Platform$Cmd$none;
						}
					}(),
					$author$project$Page$Quiet);
			case 10:
				var k = msg.a;
				return _Utils_Tuple3(
					_Utils_eq(
						model.g,
						$elm$core$Maybe$Just(k)) ? _Utils_update(
						model,
						{g: $elm$core$Maybe$Nothing}) : model,
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 11:
				var action = msg.a;
				var name = msg.b;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{
							g: $elm$core$Maybe$Nothing,
							m: A2($elm$core$Set$insert, name, model.m)
						}),
					A2(
						function () {
							switch (action) {
								case 0:
									return $author$project$Api$startApp;
								case 1:
									return $author$project$Api$stopApp;
								default:
									return $author$project$Api$restartApp;
							}
						}(),
						name,
						A2($author$project$Pages$Dashboard$Done, action, name)),
					$author$project$Page$Quiet);
			default:
				var action = msg.a;
				var name = msg.b;
				var r = msg.c;
				var m = _Utils_update(
					model,
					{
						m: A2($elm$core$Set$remove, name, model.m)
					});
				if (!r.$) {
					return _Utils_Tuple3(
						m,
						$author$project$Api$appsSummary($author$project$Pages$Dashboard$GotApps),
						A3(
							$author$project$Page$Toast,
							0,
							name + (' ' + $author$project$Pages$Dashboard$past(action)),
							$elm$core$Maybe$Nothing));
				} else {
					var e = r.a;
					return _Utils_Tuple3(
						m,
						$author$project$Api$appsSummary($author$project$Pages$Dashboard$GotApps),
						A2(
							$author$project$Page$fail,
							'Couldn\'t ' + ($author$project$Pages$Dashboard$verb(action) + (' ' + name)),
							e));
				}
		}
	});
var $author$project$Pages$Deploy$NoOp = {$: 7};
var $author$project$Pages$Deploy$isLatest = function (model) {
	var _v0 = model.ak;
	if ((_v0.$ === 1) && _v0.a.b) {
		var _v1 = _v0.a;
		var d = _v1.a;
		return _Utils_eq(d.S, model.S);
	} else {
		return false;
	}
};
var $elm$core$Result$toMaybe = function (result) {
	if (!result.$) {
		var v = result.a;
		return $elm$core$Maybe$Just(v);
	} else {
		return $elm$core$Maybe$Nothing;
	}
};
var $author$project$Pages$Deploy$update = F3(
	function (_v0, msg, model) {
		switch (msg.$) {
			case 0:
				var r = msg.a;
				var _v2 = A2($author$project$Page$loaded, model.ak, r);
				var v = _v2.a;
				var out = _v2.b;
				var m = _Utils_update(
					model,
					{ak: v});
				var _v3 = function () {
					if ($author$project$Pages$Deploy$isLatest(m) && _Utils_eq(m.T, $elm$core$Maybe$Nothing)) {
						var _v4 = $author$project$Logs$init(m.cm);
						var l = _v4.a;
						var c = _v4.b;
						return _Utils_Tuple2(
							_Utils_update(
								m,
								{
									T: $elm$core$Maybe$Just(l)
								}),
							A2($elm$core$Platform$Cmd$map, $author$project$Pages$Deploy$LogsMsg, c));
					} else {
						return _Utils_Tuple2(m, $elm$core$Platform$Cmd$none);
					}
				}();
				var m2 = _v3.a;
				var logCmd = _v3.b;
				return _Utils_Tuple3(
					m2,
					$elm$core$Platform$Cmd$batch(
						_List_fromArray(
							[
								logCmd,
								A2(
								$elm$core$Task$attempt,
								function (_v6) {
									return $author$project$Pages$Deploy$NoOp;
								},
								A2(
									$elm$core$Task$andThen,
									function (_v5) {
										return A3($elm$browser$Browser$Dom$setViewportOf, 'deploy-log', 0, 1.0e9);
									},
									$elm$core$Process$sleep(30)))
							])),
					out);
			case 1:
				var r = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{
							eo: A2(
								$elm$core$Maybe$andThen,
								function ($) {
									return $.eo;
								},
								$elm$core$Result$toMaybe(r))
						}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 2:
				return _Utils_Tuple3(
					model,
					A3($author$project$Api$deploys, model.cm, 50, $author$project$Pages$Deploy$GotDeploys),
					$author$project$Page$Quiet);
			case 6:
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{ak: $author$project$Page$Loading}),
					$author$project$Pages$Deploy$refresh(model),
					$author$project$Page$Quiet);
			case 3:
				return _Utils_Tuple3(
					model,
					$elm$core$Platform$Cmd$none,
					A2(
						$author$project$Page$Copy,
						A2(
							$elm$core$Maybe$withDefault,
							'',
							A2(
								$elm$core$Maybe$map,
								function ($) {
									return $.dZ;
								},
								$author$project$Pages$Deploy$current(model))),
						'Deploy log'));
			case 4:
				var t = msg.a;
				var label = msg.b;
				return _Utils_Tuple3(
					model,
					$elm$core$Platform$Cmd$none,
					A2($author$project$Page$Copy, t, label));
			case 5:
				var lm = msg.a;
				var _v7 = model.T;
				if (!_v7.$) {
					var l = _v7.a;
					var _v8 = A2($author$project$Logs$update, lm, l);
					var l2 = _v8.a;
					var c = _v8.b;
					var out = _v8.c;
					return _Utils_Tuple3(
						_Utils_update(
							model,
							{
								T: $elm$core$Maybe$Just(l2)
							}),
						A2($elm$core$Platform$Cmd$map, $author$project$Pages$Deploy$LogsMsg, c),
						out);
				} else {
					return _Utils_Tuple3(model, $elm$core$Platform$Cmd$none, $author$project$Page$Quiet);
				}
			default:
				return _Utils_Tuple3(model, $elm$core$Platform$Cmd$none, $author$project$Page$Quiet);
		}
	});
var $author$project$Pages$Health$Asking = {$: 1};
var $author$project$Pages$Health$Disarm = function (a) {
	return {$: 6, a: a};
};
var $author$project$Pages$Health$Polled = function (a) {
	return {$: 10, a: a};
};
var $author$project$Pages$Health$RebootStarted = function (a) {
	return {$: 8, a: a};
};
var $author$project$Pages$Health$Waiting = function (a) {
	return {$: 2, a: a};
};
var $author$project$Api$rebootServer = A3($author$project$Api$act, 'POST', '/server/reboot', $elm$core$Maybe$Nothing);
var $author$project$Pages$Health$update = F3(
	function (_v0, msg, model) {
		switch (msg.$) {
			case 0:
				var r = msg.a;
				var _v2 = A2($author$project$Page$loaded, model.ba, r);
				var v = _v2.a;
				var out = _v2.b;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{ah: false, ba: v}),
					$elm$core$Platform$Cmd$none,
					out);
			case 1:
				return _Utils_Tuple3(
					model,
					$author$project$Api$serverHealth($author$project$Pages$Health$GotHealth),
					$author$project$Page$Quiet);
			case 2:
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{ah: true}),
					$author$project$Api$serverHealth($author$project$Pages$Health$GotHealth),
					$author$project$Page$Quiet);
			case 3:
				var k = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{
							aw: A2($elm$core$Set$member, k, model.aw) ? A2($elm$core$Set$remove, k, model.aw) : A2($elm$core$Set$insert, k, model.aw)
						}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 4:
				var cmd = msg.a;
				return _Utils_Tuple3(
					model,
					$elm$core$Platform$Cmd$none,
					A2($author$project$Page$Copy, cmd, 'Command'));
			case 5:
				var a = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{g: a}),
					function () {
						if (!a.$) {
							var k = a.a;
							return A2(
								$elm$core$Task$perform,
								function (_v4) {
									return $author$project$Pages$Health$Disarm(k);
								},
								$elm$core$Process$sleep(4000));
						} else {
							return $elm$core$Platform$Cmd$none;
						}
					}(),
					$author$project$Page$Quiet);
			case 6:
				var k = msg.a;
				return _Utils_Tuple3(
					_Utils_eq(
						model.g,
						$elm$core$Maybe$Just(k)) ? _Utils_update(
						model,
						{g: $elm$core$Maybe$Nothing}) : model,
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 7:
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{g: $elm$core$Maybe$Nothing, D: $author$project$Pages$Health$Asking}),
					$author$project$Api$rebootServer($author$project$Pages$Health$RebootStarted),
					$author$project$Page$Quiet);
			case 8:
				if (!msg.a.$) {
					return _Utils_Tuple3(
						_Utils_update(
							model,
							{
								D: $author$project$Pages$Health$Waiting(
									{bA: false})
							}),
						$elm$core$Platform$Cmd$none,
						A3(
							$author$project$Page$Toast,
							0,
							'Rebooting the server',
							$elm$core$Maybe$Just('Apps are down for a minute or two. This page shows when it\'s back.')));
				} else {
					var e = msg.a.a;
					return _Utils_Tuple3(
						_Utils_update(
							model,
							{D: $author$project$Pages$Health$Idle}),
						$elm$core$Platform$Cmd$none,
						A2($author$project$Page$fail, 'Couldn\'t reboot', e));
				}
			case 9:
				return _Utils_Tuple3(
					model,
					$author$project$Api$serverHealth($author$project$Pages$Health$Polled),
					$author$project$Page$Quiet);
			default:
				var r = msg.a;
				var _v5 = _Utils_Tuple2(model.D, r);
				if (_v5.a.$ === 2) {
					if (!_v5.b.$) {
						var w = _v5.a.a;
						var h = _v5.b.a;
						return w.bA ? _Utils_Tuple3(
							_Utils_update(
								model,
								{
									ba: $author$project$Page$Got(h),
									D: $author$project$Pages$Health$Idle
								}),
							$elm$core$Platform$Cmd$none,
							A3($author$project$Page$Toast, 0, 'The server is back', $elm$core$Maybe$Nothing)) : _Utils_Tuple3(model, $elm$core$Platform$Cmd$none, $author$project$Page$Quiet);
					} else {
						if (!_v5.b.a.$) {
							var _v6 = _v5.b.a;
							return _Utils_Tuple3(
								model,
								$elm$core$Platform$Cmd$none,
								$author$project$Page$Failed($author$project$Api$Unauthorized));
						} else {
							return _Utils_Tuple3(
								_Utils_update(
									model,
									{
										D: $author$project$Pages$Health$Waiting(
											{bA: true})
									}),
								$elm$core$Platform$Cmd$none,
								$author$project$Page$Quiet);
						}
					}
				} else {
					return _Utils_Tuple3(model, $elm$core$Platform$Cmd$none, $author$project$Page$Quiet);
				}
		}
	});
var $author$project$Pages$Settings$Disarm = function (a) {
	return {$: 6, a: a};
};
var $author$project$Pages$Settings$GhcrRemoved = function (a) {
	return {$: 33, a: a};
};
var $author$project$Pages$Settings$GhcrSaved = function (a) {
	return {$: 31, a: a};
};
var $author$project$Pages$Settings$PwChanged = function (a) {
	return {$: 19, a: a};
};
var $author$project$Pages$Settings$Revoked = function (a) {
	return {$: 22, a: a};
};
var $author$project$Pages$Settings$S3Removed = function (a) {
	return {$: 28, a: a};
};
var $author$project$Pages$Settings$S3Saved = function (a) {
	return {$: 26, a: a};
};
var $author$project$Pages$Settings$UserAdded = F2(
	function (a, b) {
		return {$: 12, a: a, b: b};
	});
var $author$project$Pages$Settings$UserDeleted = F2(
	function (a, b) {
		return {$: 14, a: a, b: b};
	});
var $author$project$Api$addUser = F2(
	function (username, password) {
		return A3(
			$author$project$Api$act,
			'POST',
			'/users',
			$elm$core$Maybe$Just(
				$elm$json$Json$Encode$object(
					_List_fromArray(
						[
							_Utils_Tuple2(
							'username',
							$elm$json$Json$Encode$string(username)),
							_Utils_Tuple2(
							'password',
							$elm$json$Json$Encode$string(password))
						]))));
	});
var $author$project$Api$changePassword = F3(
	function (id, password, current) {
		return A3(
			$author$project$Api$act,
			'POST',
			'/users/' + ($elm$url$Url$percentEncode(id) + '/password'),
			$elm$core$Maybe$Just(
				$elm$json$Json$Encode$object(
					A2(
						$elm$core$List$cons,
						_Utils_Tuple2(
							'password',
							$elm$json$Json$Encode$string(password)),
						function () {
							if (!current.$) {
								var c = current.a;
								return _List_fromArray(
									[
										_Utils_Tuple2(
										'current_password',
										$elm$json$Json$Encode$string(c))
									]);
							} else {
								return _List_Nil;
							}
						}()))));
	});
var $author$project$Api$deleteGhcr = A3($author$project$Api$act, 'DELETE', '/config/ghcr', $elm$core$Maybe$Nothing);
var $author$project$Api$deleteS3 = A3($author$project$Api$act, 'DELETE', '/config/s3', $elm$core$Maybe$Nothing);
var $author$project$Api$deleteUser = function (id) {
	return A3(
		$author$project$Api$act,
		'DELETE',
		'/users/' + $elm$url$Url$percentEncode(id),
		$elm$core$Maybe$Nothing);
};
var $author$project$Pages$Settings$done = F5(
	function (model, ok, reload, failing, r) {
		if (!r.$) {
			return _Utils_Tuple3(
				model,
				reload,
				A3($author$project$Page$Toast, 0, ok, $elm$core$Maybe$Nothing));
		} else {
			var e = r.a;
			return _Utils_Tuple3(
				model,
				$elm$core$Platform$Cmd$none,
				A2($author$project$Page$fail, failing, e));
		}
	});
var $author$project$Pages$Settings$loaded = F3(
	function (old, r, set) {
		var _v0 = A2($author$project$Page$loaded, old, r);
		var v = _v0.a;
		var out = _v0.b;
		return _Utils_Tuple3(
			set(v),
			$elm$core$Platform$Cmd$none,
			out);
	});
var $author$project$Api$revokeMcp = function (id) {
	return A3(
		$author$project$Api$act,
		'DELETE',
		'/mcp/connections/' + $elm$url$Url$percentEncode(id),
		$elm$core$Maybe$Nothing);
};
var $author$project$Api$setGhcr = function (token) {
	return A3(
		$author$project$Api$act,
		'POST',
		'/config/ghcr',
		$elm$core$Maybe$Just(
			$elm$json$Json$Encode$object(
				_List_fromArray(
					[
						_Utils_Tuple2(
						'token',
						$elm$json$Json$Encode$string(token))
					]))));
};
var $elm$json$Json$Encode$null = _Json_encodeNull;
var $author$project$Api$setS3 = function (input) {
	var optional = function (s) {
		return $elm$core$String$isEmpty(
			$elm$core$String$trim(s)) ? $elm$json$Json$Encode$null : $elm$json$Json$Encode$string(
			$elm$core$String$trim(s));
	};
	return A3(
		$author$project$Api$act,
		'POST',
		'/config/s3',
		$elm$core$Maybe$Just(
			$elm$json$Json$Encode$object(
				_List_fromArray(
					[
						_Utils_Tuple2(
						'access_key_id',
						$elm$json$Json$Encode$string(
							$elm$core$String$trim(input.bF))),
						_Utils_Tuple2(
						'secret_access_key',
						$elm$json$Json$Encode$string(input.cD)),
						_Utils_Tuple2(
						'bucket',
						$elm$json$Json$Encode$string(
							$elm$core$String$trim(input.bG))),
						_Utils_Tuple2(
						'region',
						$elm$json$Json$Encode$string(
							$elm$core$String$trim(input.bT))),
						_Utils_Tuple2(
						'endpoint',
						optional(input.bJ)),
						_Utils_Tuple2(
						'path_prefix',
						optional(input.bQ))
					]))));
};
var $author$project$Pages$Settings$update = F3(
	function (_v0, msg, model) {
		switch (msg.$) {
			case 0:
				var r = msg.a;
				return A3(
					$author$project$Pages$Settings$loaded,
					model.bb,
					r,
					function (v) {
						return _Utils_update(
							model,
							{bb: v});
					});
			case 1:
				var r = msg.a;
				return A3(
					$author$project$Pages$Settings$loaded,
					model.bj,
					r,
					function (v) {
						return _Utils_update(
							model,
							{bj: v});
					});
			case 2:
				var r = msg.a;
				return A3(
					$author$project$Pages$Settings$loaded,
					model.bd,
					r,
					function (v) {
						return _Utils_update(
							model,
							{bd: v});
					});
			case 3:
				var r = msg.a;
				return A3(
					$author$project$Pages$Settings$loaded,
					model.aT,
					r,
					function (v) {
						return _Utils_update(
							model,
							{aT: v});
					});
			case 4:
				var r = msg.a;
				return A3(
					$author$project$Pages$Settings$loaded,
					model.aM,
					r,
					function (v) {
						return _Utils_update(
							model,
							{aM: v});
					});
			case 5:
				var a = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{g: a}),
					function () {
						if (!a.$) {
							var k = a.a;
							return A2(
								$elm$core$Task$perform,
								function (_v3) {
									return $author$project$Pages$Settings$Disarm(k);
								},
								$elm$core$Process$sleep(4000));
						} else {
							return $elm$core$Platform$Cmd$none;
						}
					}(),
					$author$project$Page$Quiet);
			case 6:
				var k = msg.a;
				return _Utils_Tuple3(
					_Utils_eq(
						model.g,
						$elm$core$Maybe$Just(k)) ? _Utils_update(
						model,
						{g: $elm$core$Maybe$Nothing}) : model,
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 7:
				var t = msg.a;
				var label = msg.b;
				return _Utils_Tuple3(
					model,
					$elm$core$Platform$Cmd$none,
					A2($author$project$Page$Copy, t, label));
			case 8:
				var b = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{aF: b, X: '', au: ''}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 9:
				var s = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{au: s}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 10:
				var s = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{X: s}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 11:
				var u = $elm$core$String$trim(model.au);
				return ((u === '') || ($elm$core$String$length(model.X) < 10)) ? _Utils_Tuple3(
					model,
					$elm$core$Platform$Cmd$none,
					A3(
						$author$project$Page$Toast,
						1,
						'Check the form',
						$elm$core$Maybe$Just('Pick a username and a password of at least 10 characters.'))) : _Utils_Tuple3(
					_Utils_update(
						model,
						{aX: true}),
					A3(
						$author$project$Api$addUser,
						u,
						model.X,
						$author$project$Pages$Settings$UserAdded(u)),
					$author$project$Page$Quiet);
			case 12:
				var u = msg.a;
				var r = msg.b;
				var m = _Utils_update(
					model,
					{aX: false});
				if (!r.$) {
					return _Utils_Tuple3(
						_Utils_update(
							m,
							{aF: false, X: '', au: ''}),
						$author$project$Api$users($author$project$Pages$Settings$GotUsers),
						A3(
							$author$project$Page$Toast,
							0,
							'Added ' + u,
							$elm$core$Maybe$Just('They can sign in now.')));
				} else {
					var e = r.a;
					return _Utils_Tuple3(
						m,
						$elm$core$Platform$Cmd$none,
						A2($author$project$Page$fail, 'Couldn\'t add account', e));
				}
			case 13:
				var u = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{g: $elm$core$Maybe$Nothing}),
					A2(
						$author$project$Api$deleteUser,
						u.S,
						$author$project$Pages$Settings$UserDeleted(u.cQ)),
					$author$project$Page$Quiet);
			case 14:
				var name = msg.a;
				var r = msg.b;
				return A5(
					$author$project$Pages$Settings$done,
					model,
					'Removed ' + name,
					$author$project$Api$users($author$project$Pages$Settings$GotUsers),
					'Couldn\'t remove account',
					r);
			case 15:
				var b = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{aH: b, ai: '', Y: ''}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 16:
				var s = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{ai: s}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 17:
				var s = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{Y: s}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 18:
				var id = msg.a;
				return ($elm$core$String$length(model.Y) < 10) ? _Utils_Tuple3(
					model,
					$elm$core$Platform$Cmd$none,
					A3(
						$author$project$Page$Toast,
						1,
						'Too short',
						$elm$core$Maybe$Just('Use at least 10 characters.'))) : _Utils_Tuple3(
					_Utils_update(
						model,
						{aV: true}),
					A4(
						$author$project$Api$changePassword,
						id,
						model.Y,
						$elm$core$Maybe$Just(model.ai),
						$author$project$Pages$Settings$PwChanged),
					$author$project$Page$Quiet);
			case 19:
				var r = msg.a;
				var m = _Utils_update(
					model,
					{aV: false});
				if (!r.$) {
					return _Utils_Tuple3(
						_Utils_update(
							m,
							{aH: false, ai: '', Y: ''}),
						$elm$core$Platform$Cmd$none,
						A3(
							$author$project$Page$Toast,
							0,
							'Password changed',
							$elm$core$Maybe$Just('Your other devices were signed out.')));
				} else {
					var e = r.a;
					return _Utils_Tuple3(
						m,
						$elm$core$Platform$Cmd$none,
						A2($author$project$Page$fail, 'Couldn\'t change password', e));
				}
			case 20:
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{as: !model.as}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 21:
				var id = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{g: $elm$core$Maybe$Nothing}),
					A2($author$project$Api$revokeMcp, id, $author$project$Pages$Settings$Revoked),
					$author$project$Page$Quiet);
			case 22:
				var r = msg.a;
				return A5(
					$author$project$Pages$Settings$done,
					model,
					'Connection revoked',
					$author$project$Api$mcpConnections($author$project$Pages$Settings$GotMcp),
					'Couldn\'t revoke connection',
					r);
			case 23:
				var b = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{L: b, t: $author$project$Pages$Settings$blankS3}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 24:
				var field = msg.a;
				var v = msg.b;
				var f = model.t;
				var f2 = function () {
					switch (field) {
						case 0:
							return _Utils_update(
								f,
								{bF: v});
						case 1:
							return _Utils_update(
								f,
								{cD: v});
						case 2:
							return _Utils_update(
								f,
								{bG: v});
						case 3:
							return _Utils_update(
								f,
								{bT: v});
						case 4:
							return _Utils_update(
								f,
								{bJ: v});
						default:
							return _Utils_update(
								f,
								{bQ: v});
					}
				}();
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{t: f2}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 25:
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{aW: true}),
					A2($author$project$Api$setS3, model.t, $author$project$Pages$Settings$S3Saved),
					$author$project$Page$Quiet);
			case 26:
				var r = msg.a;
				var m = _Utils_update(
					model,
					{aW: false});
				if (!r.$) {
					return _Utils_Tuple3(
						_Utils_update(
							m,
							{L: false, t: $author$project$Pages$Settings$blankS3}),
						$author$project$Api$s3Config($author$project$Pages$Settings$GotS3),
						A3($author$project$Page$Toast, 0, 'S3 configuration saved', $elm$core$Maybe$Nothing));
				} else {
					var e = r.a;
					return _Utils_Tuple3(
						m,
						$elm$core$Platform$Cmd$none,
						A2($author$project$Page$fail, 'Couldn\'t save S3 configuration', e));
				}
			case 27:
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{g: $elm$core$Maybe$Nothing}),
					$author$project$Api$deleteS3($author$project$Pages$Settings$S3Removed),
					$author$project$Page$Quiet);
			case 28:
				var r = msg.a;
				return function (_v8) {
					var m = _v8.a;
					var c = _v8.b;
					var o = _v8.c;
					if ((o.$ === 1) && (!o.a)) {
						var _v10 = o.a;
						var t = o.b;
						return _Utils_Tuple3(
							m,
							c,
							A3(
								$author$project$Page$Toast,
								0,
								t,
								$elm$core$Maybe$Just('Backups stop until it\'s set again.')));
					} else {
						return _Utils_Tuple3(m, c, o);
					}
				}(
					A5(
						$author$project$Pages$Settings$done,
						model,
						'S3 configuration removed',
						$author$project$Api$s3Config($author$project$Pages$Settings$GotS3),
						'Couldn\'t remove S3 configuration',
						r));
			case 29:
				var s = msg.a;
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{R: s}),
					$elm$core$Platform$Cmd$none,
					$author$project$Page$Quiet);
			case 30:
				return ($elm$core$String$trim(model.R) === '') ? _Utils_Tuple3(model, $elm$core$Platform$Cmd$none, $author$project$Page$Quiet) : _Utils_Tuple3(
					_Utils_update(
						model,
						{aU: true}),
					A2(
						$author$project$Api$setGhcr,
						$elm$core$String$trim(model.R),
						$author$project$Pages$Settings$GhcrSaved),
					$author$project$Page$Quiet);
			case 31:
				var r = msg.a;
				var m = _Utils_update(
					model,
					{aU: false});
				if (!r.$) {
					return _Utils_Tuple3(
						_Utils_update(
							m,
							{R: ''}),
						$author$project$Api$ghcrConfig($author$project$Pages$Settings$GotGhcr),
						A3($author$project$Page$Toast, 0, 'GHCR token saved', $elm$core$Maybe$Nothing));
				} else {
					var e = r.a;
					return _Utils_Tuple3(
						m,
						$elm$core$Platform$Cmd$none,
						A2($author$project$Page$fail, 'Couldn\'t save GHCR token', e));
				}
			case 32:
				return _Utils_Tuple3(
					_Utils_update(
						model,
						{g: $elm$core$Maybe$Nothing}),
					$author$project$Api$deleteGhcr($author$project$Pages$Settings$GhcrRemoved),
					$author$project$Page$Quiet);
			default:
				var r = msg.a;
				return A5(
					$author$project$Pages$Settings$done,
					model,
					'GHCR token removed',
					$author$project$Api$ghcrConfig($author$project$Pages$Settings$GotGhcr),
					'Couldn\'t remove GHCR token',
					r);
		}
	});
var $author$project$Main$update = F2(
	function (msg, model) {
		switch (msg.$) {
			case 0:
				if (!msg.a.$) {
					var url = msg.a.a;
					var _v1 = _Utils_Tuple2(
						$author$project$Route$fromUrl(url),
						model.ac);
					if ((_v1.a.$ === 1) && (_v1.b.$ === 1)) {
						var _v2 = _v1.a;
						var a = _v2.a;
						var _v3 = _v1.b;
						var b = _v3.a;
						return _Utils_eq(a, b) ? _Utils_Tuple2(
							model,
							A2(
								$elm$browser$Browser$Navigation$replaceUrl,
								model.bM,
								$elm$url$Url$toString(url))) : _Utils_Tuple2(
							_Utils_update(
								model,
								{E: false}),
							A2(
								$elm$browser$Browser$Navigation$pushUrl,
								model.bM,
								$elm$url$Url$toString(url)));
					} else {
						return _Utils_Tuple2(
							_Utils_update(
								model,
								{E: false}),
							A2(
								$elm$browser$Browser$Navigation$pushUrl,
								model.bM,
								$elm$url$Url$toString(url)));
					}
				} else {
					var href = msg.a.a;
					return _Utils_Tuple2(
						model,
						$elm$browser$Browser$Navigation$load(href));
				}
			case 1:
				var url = msg.a;
				return A2(
					$author$project$Main$navigate,
					$author$project$Route$fromUrl(url),
					model);
			case 2:
				var t = msg.a;
				return _Utils_Tuple2(
					_Utils_update(
						model,
						{Z: t}),
					$elm$core$Platform$Cmd$none);
			case 3:
				var z = msg.a;
				return _Utils_Tuple2(
					_Utils_update(
						model,
						{cX: z}),
					$elm$core$Platform$Cmd$none);
			case 4:
				var r = msg.a;
				if (!r.$) {
					var me = r.a;
					return _Utils_Tuple2(
						_Utils_update(
							model,
							{ar: me}),
						$elm$core$Platform$Cmd$none);
				} else {
					if (!r.a.$) {
						var _v5 = r.a;
						return _Utils_Tuple2(
							model,
							$elm$browser$Browser$Navigation$load('/login'));
					} else {
						return _Utils_Tuple2(model, $elm$core$Platform$Cmd$none);
					}
				}
			case 5:
				var v = msg.a;
				var visible = !v;
				return _Utils_Tuple2(
					_Utils_update(
						model,
						{bk: visible}),
					(visible && (!model.bk)) ? $elm$core$Platform$Cmd$batch(
						_List_fromArray(
							[
								$author$project$Main$refresh(model.l),
								A2($elm$core$Task$perform, $author$project$Main$Now, $elm$time$Time$now)
							])) : $elm$core$Platform$Cmd$none);
			case 6:
				var next = (model.N === 'dark') ? 'light' : 'dark';
				return _Utils_Tuple2(
					_Utils_update(
						model,
						{N: next}),
					$author$project$Main$out(
						$elm$json$Json$Encode$object(
							_List_fromArray(
								[
									_Utils_Tuple2(
									'kind',
									$elm$json$Json$Encode$string('theme')),
									_Utils_Tuple2(
									'value',
									$elm$json$Json$Encode$string(next))
								]))));
			case 7:
				return _Utils_Tuple2(
					_Utils_update(
						model,
						{E: !model.E}),
					$elm$core$Platform$Cmd$none);
			case 8:
				var id = msg.a;
				return _Utils_Tuple2(
					_Utils_eq(
						A2(
							$elm$core$Maybe$map,
							function ($) {
								return $.S;
							},
							model.aZ),
						$elm$core$Maybe$Just(id)) ? _Utils_update(
						model,
						{aZ: $elm$core$Maybe$Nothing}) : model,
					$elm$core$Platform$Cmd$none);
			case 9:
				return _Utils_Tuple2(model, $elm$core$Platform$Cmd$none);
			case 10:
				var m = msg.a;
				var _v6 = model.l;
				if (!_v6.$) {
					var p = _v6.a;
					return A4(
						$author$project$Main$step,
						$author$project$Main$DashboardP,
						$author$project$Main$DashboardMsg,
						model,
						A3(
							$author$project$Pages$Dashboard$update,
							$author$project$Main$ctxOf(model),
							m,
							p));
				} else {
					return _Utils_Tuple2(model, $elm$core$Platform$Cmd$none);
				}
			case 11:
				var m = msg.a;
				var _v7 = model.l;
				if (_v7.$ === 1) {
					var p = _v7.a;
					return A4(
						$author$project$Main$step,
						$author$project$Main$AppP,
						$author$project$Main$AppMsg,
						model,
						A3(
							$author$project$Pages$App$update,
							$author$project$Main$ctxOf(model),
							m,
							p));
				} else {
					return _Utils_Tuple2(model, $elm$core$Platform$Cmd$none);
				}
			case 12:
				var m = msg.a;
				var _v8 = model.l;
				if (_v8.$ === 2) {
					var p = _v8.a;
					return A4(
						$author$project$Main$step,
						$author$project$Main$DeployP,
						$author$project$Main$DeployMsg,
						model,
						A3(
							$author$project$Pages$Deploy$update,
							$author$project$Main$ctxOf(model),
							m,
							p));
				} else {
					return _Utils_Tuple2(model, $elm$core$Platform$Cmd$none);
				}
			case 13:
				var m = msg.a;
				var _v9 = model.l;
				if (_v9.$ === 3) {
					var p = _v9.a;
					return A4(
						$author$project$Main$step,
						$author$project$Main$BackupsP,
						$author$project$Main$BackupsMsg,
						model,
						A3(
							$author$project$Pages$Backups$update,
							$author$project$Main$ctxOf(model),
							m,
							p));
				} else {
					return _Utils_Tuple2(model, $elm$core$Platform$Cmd$none);
				}
			case 14:
				var m = msg.a;
				var _v10 = model.l;
				if (_v10.$ === 4) {
					var p = _v10.a;
					return A4(
						$author$project$Main$step,
						$author$project$Main$HealthP,
						$author$project$Main$HealthMsg,
						model,
						A3(
							$author$project$Pages$Health$update,
							$author$project$Main$ctxOf(model),
							m,
							p));
				} else {
					return _Utils_Tuple2(model, $elm$core$Platform$Cmd$none);
				}
			default:
				var m = msg.a;
				var _v11 = model.l;
				if (_v11.$ === 5) {
					var p = _v11.a;
					return A4(
						$author$project$Main$step,
						$author$project$Main$SettingsP,
						$author$project$Main$SettingsMsg,
						model,
						A3(
							$author$project$Pages$Settings$update,
							$author$project$Main$ctxOf(model),
							m,
							p));
				} else {
					return _Utils_Tuple2(model, $elm$core$Platform$Cmd$none);
				}
		}
	});
var $author$project$Main$ToggleTheme = {$: 6};
var $elm$html$Html$a = _VirtualDom_node('a');
var $author$project$Main$ToggleMenu = {$: 7};
var $elm$html$Html$Attributes$stringProperty = F2(
	function (key, string) {
		return A2(
			_VirtualDom_property,
			key,
			$elm$json$Json$Encode$string(string));
	});
var $elm$html$Html$Attributes$action = function (uri) {
	return A2(
		$elm$html$Html$Attributes$stringProperty,
		'action',
		_VirtualDom_noJavaScriptUri(uri));
};
var $elm$virtual_dom$VirtualDom$attribute = F2(
	function (key, value) {
		return A2(
			_VirtualDom_attribute,
			_VirtualDom_noOnOrFormAction(key),
			_VirtualDom_noJavaScriptOrHtmlUri(value));
	});
var $elm$html$Html$Attributes$attribute = $elm$virtual_dom$VirtualDom$attribute;
var $elm$html$Html$button = _VirtualDom_node('button');
var $elm$html$Html$Attributes$class = $elm$html$Html$Attributes$stringProperty('className');
var $elm$html$Html$div = _VirtualDom_node('div');
var $elm$html$Html$form = _VirtualDom_node('form');
var $elm$html$Html$Attributes$href = function (url) {
	return A2(
		$elm$html$Html$Attributes$stringProperty,
		'href',
		_VirtualDom_noJavaScriptUri(url));
};
var $author$project$Icon$Icon = $elm$core$Basics$identity;
var $author$project$Icon$P = function (a) {
	return {$: 0, a: a};
};
var $author$project$Icon$logOut = _List_fromArray(
	[
		$author$project$Icon$P('M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4'),
		$author$project$Icon$P('m16 17 5-5-5-5'),
		$author$project$Icon$P('M21 12H9')
	]);
var $elm$html$Html$Attributes$method = $elm$html$Html$Attributes$stringProperty('method');
var $elm$virtual_dom$VirtualDom$Normal = function (a) {
	return {$: 0, a: a};
};
var $elm$virtual_dom$VirtualDom$on = _VirtualDom_on;
var $elm$html$Html$Events$on = F2(
	function (event, decoder) {
		return A2(
			$elm$virtual_dom$VirtualDom$on,
			event,
			$elm$virtual_dom$VirtualDom$Normal(decoder));
	});
var $elm$html$Html$Events$onClick = function (msg) {
	return A2(
		$elm$html$Html$Events$on,
		'click',
		$elm$json$Json$Decode$succeed(msg));
};
var $elm$html$Html$p = _VirtualDom_node('p');
var $author$project$Icon$settings = _List_fromArray(
	[
		$author$project$Icon$P('M21 4h-7'),
		$author$project$Icon$P('M10 4H3'),
		$author$project$Icon$P('M21 12h-9'),
		$author$project$Icon$P('M8 12H3'),
		$author$project$Icon$P('M21 20h-5'),
		$author$project$Icon$P('M12 20H3'),
		$author$project$Icon$P('M14 2v4'),
		$author$project$Icon$P('M8 10v4'),
		$author$project$Icon$P('M16 18v4')
	]);
var $elm$html$Html$span = _VirtualDom_node('span');
var $elm$html$Html$strong = _VirtualDom_node('strong');
var $elm$virtual_dom$VirtualDom$text = _VirtualDom_text;
var $elm$html$Html$text = $elm$virtual_dom$VirtualDom$text;
var $elm$core$String$toUpper = _String_toUpper;
var $elm$html$Html$Attributes$type_ = $elm$html$Html$Attributes$stringProperty('type');
var $author$project$Icon$C = F3(
	function (a, b, c) {
		return {$: 1, a: a, b: b, c: c};
	});
var $author$project$Icon$user = _List_fromArray(
	[
		$author$project$Icon$P('M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2'),
		A3($author$project$Icon$C, 12, 7, 4)
	]);
var $author$project$Ui$none = $elm$html$Html$text('');
var $author$project$Ui$viewIf = F2(
	function (ok, html) {
		return ok ? html : $author$project$Ui$none;
	});
var $elm$svg$Svg$Attributes$class = _VirtualDom_attribute('class');
var $elm$svg$Svg$Attributes$fill = _VirtualDom_attribute('fill');
var $elm$svg$Svg$Attributes$height = _VirtualDom_attribute('height');
var $elm$svg$Svg$trustedNode = _VirtualDom_nodeNS('http://www.w3.org/2000/svg');
var $elm$svg$Svg$circle = $elm$svg$Svg$trustedNode('circle');
var $elm$svg$Svg$Attributes$cx = _VirtualDom_attribute('cx');
var $elm$svg$Svg$Attributes$cy = _VirtualDom_attribute('cy');
var $elm$svg$Svg$Attributes$d = _VirtualDom_attribute('d');
var $elm$svg$Svg$ellipse = $elm$svg$Svg$trustedNode('ellipse');
var $elm$core$String$fromFloat = _String_fromNumber;
var $author$project$Icon$f = $elm$core$String$fromFloat;
var $elm$svg$Svg$path = $elm$svg$Svg$trustedNode('path');
var $elm$svg$Svg$Attributes$r = _VirtualDom_attribute('r');
var $elm$svg$Svg$rect = $elm$svg$Svg$trustedNode('rect');
var $elm$svg$Svg$Attributes$rx = _VirtualDom_attribute('rx');
var $elm$svg$Svg$Attributes$ry = _VirtualDom_attribute('ry');
var $elm$svg$Svg$Attributes$width = _VirtualDom_attribute('width');
var $elm$svg$Svg$Attributes$x = _VirtualDom_attribute('x');
var $elm$svg$Svg$Attributes$y = _VirtualDom_attribute('y');
var $author$project$Icon$shape = function (s) {
	switch (s.$) {
		case 0:
			var d = s.a;
			return A2(
				$elm$svg$Svg$path,
				_List_fromArray(
					[
						$elm$svg$Svg$Attributes$d(d)
					]),
				_List_Nil);
		case 1:
			var cx = s.a;
			var cy = s.b;
			var r = s.c;
			return A2(
				$elm$svg$Svg$circle,
				_List_fromArray(
					[
						$elm$svg$Svg$Attributes$cx(
						$author$project$Icon$f(cx)),
						$elm$svg$Svg$Attributes$cy(
						$author$project$Icon$f(cy)),
						$elm$svg$Svg$Attributes$r(
						$author$project$Icon$f(r))
					]),
				_List_Nil);
		case 2:
			var x_ = s.a;
			var y = s.b;
			var w = s.c;
			var h = s.d;
			var rx = s.e;
			return A2(
				$elm$svg$Svg$rect,
				_List_fromArray(
					[
						$elm$svg$Svg$Attributes$x(
						$author$project$Icon$f(x_)),
						$elm$svg$Svg$Attributes$y(
						$author$project$Icon$f(y)),
						$elm$svg$Svg$Attributes$width(
						$author$project$Icon$f(w)),
						$elm$svg$Svg$Attributes$height(
						$author$project$Icon$f(h)),
						$elm$svg$Svg$Attributes$rx(
						$author$project$Icon$f(rx))
					]),
				_List_Nil);
		default:
			var cx = s.a;
			var cy = s.b;
			var rx = s.c;
			var ry = s.d;
			return A2(
				$elm$svg$Svg$ellipse,
				_List_fromArray(
					[
						$elm$svg$Svg$Attributes$cx(
						$author$project$Icon$f(cx)),
						$elm$svg$Svg$Attributes$cy(
						$author$project$Icon$f(cy)),
						$elm$svg$Svg$Attributes$rx(
						$author$project$Icon$f(rx)),
						$elm$svg$Svg$Attributes$ry(
						$author$project$Icon$f(ry))
					]),
				_List_Nil);
	}
};
var $elm$svg$Svg$Attributes$stroke = _VirtualDom_attribute('stroke');
var $elm$svg$Svg$Attributes$strokeLinecap = _VirtualDom_attribute('stroke-linecap');
var $elm$svg$Svg$Attributes$strokeLinejoin = _VirtualDom_attribute('stroke-linejoin');
var $elm$svg$Svg$Attributes$strokeWidth = _VirtualDom_attribute('stroke-width');
var $elm$svg$Svg$svg = $elm$svg$Svg$trustedNode('svg');
var $elm$svg$Svg$Attributes$viewBox = _VirtualDom_attribute('viewBox');
var $author$project$Icon$viewSized = F2(
	function (size, _v0) {
		var shapes = _v0;
		return A2(
			$elm$svg$Svg$svg,
			_List_fromArray(
				[
					$elm$svg$Svg$Attributes$class('ico'),
					$elm$svg$Svg$Attributes$width(
					$elm$core$String$fromInt(size)),
					$elm$svg$Svg$Attributes$height(
					$elm$core$String$fromInt(size)),
					$elm$svg$Svg$Attributes$viewBox('0 0 24 24'),
					$elm$svg$Svg$Attributes$fill('none'),
					$elm$svg$Svg$Attributes$stroke('currentColor'),
					$elm$svg$Svg$Attributes$strokeWidth('2'),
					$elm$svg$Svg$Attributes$strokeLinecap('round'),
					$elm$svg$Svg$Attributes$strokeLinejoin('round'),
					A2($elm$html$Html$Attributes$attribute, 'aria-hidden', 'true')
				]),
			A2($elm$core$List$map, $author$project$Icon$shape, shapes));
	});
var $author$project$Main$accountMenu = function (model) {
	var name = A2(
		$elm$core$Maybe$map,
		function ($) {
			return $.cQ;
		},
		A2(
			$elm$core$Maybe$andThen,
			function ($) {
				return $.eN;
			},
			model.ar));
	var initial = A2(
		$elm$core$Maybe$withDefault,
		'·',
		A2(
			$elm$core$Maybe$map,
			A2(
				$elm$core$Basics$composeR,
				$elm$core$String$left(1),
				$elm$core$String$toUpper),
			name));
	return A2(
		$elm$html$Html$div,
		_List_fromArray(
			[
				$elm$html$Html$Attributes$class('account')
			]),
		_List_fromArray(
			[
				A2(
				$elm$html$Html$button,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('avatar'),
						$elm$html$Html$Attributes$type_('button'),
						$elm$html$Html$Events$onClick($author$project$Main$ToggleMenu),
						A2($elm$html$Html$Attributes$attribute, 'aria-label', 'Account'),
						A2(
						$elm$html$Html$Attributes$attribute,
						'aria-expanded',
						model.E ? 'true' : 'false')
					]),
				_List_fromArray(
					[
						function () {
						if (!name.$) {
							return $elm$html$Html$text(initial);
						} else {
							return A2($author$project$Icon$viewSized, 17, $author$project$Icon$user);
						}
					}()
					])),
				A2(
				$author$project$Ui$viewIf,
				model.E,
				A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('scrim'),
							$elm$html$Html$Events$onClick($author$project$Main$ToggleMenu)
						]),
					_List_Nil)),
				A2(
				$author$project$Ui$viewIf,
				model.E,
				A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('menu')
						]),
					_List_fromArray(
						[
							A2(
							$elm$html$Html$p,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('menu-who')
								]),
							_List_fromArray(
								[
									A2(
									$elm$html$Html$span,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('eyebrow')
										]),
									_List_fromArray(
										[
											$elm$html$Html$text('Signed in as')
										])),
									A2(
									$elm$html$Html$strong,
									_List_Nil,
									_List_fromArray(
										[
											$elm$html$Html$text(
											function () {
												var _v1 = _Utils_Tuple2(
													name,
													A2(
														$elm$core$Maybe$map,
														function ($) {
															return $.eQ;
														},
														model.ar));
												if (!_v1.a.$) {
													var n = _v1.a.a;
													return n;
												} else {
													return 'the admin token';
												}
											}())
										]))
								])),
							A2(
							$elm$html$Html$a,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('menu-item'),
									$elm$html$Html$Attributes$href('/settings')
								]),
							_List_fromArray(
								[
									A2($author$project$Icon$viewSized, 16, $author$project$Icon$settings),
									$elm$html$Html$text('Settings')
								])),
							A2(
							$elm$html$Html$form,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$method('post'),
									$elm$html$Html$Attributes$action('/logout')
								]),
							_List_fromArray(
								[
									A2(
									$elm$html$Html$button,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('menu-item'),
											$elm$html$Html$Attributes$type_('submit')
										]),
									_List_fromArray(
										[
											A2($author$project$Icon$viewSized, 16, $author$project$Icon$logOut),
											$elm$html$Html$text('Sign out')
										]))
								]))
						])))
			]));
};
var $author$project$Icon$checkCircle = _List_fromArray(
	[
		A3($author$project$Icon$C, 12, 12, 10),
		$author$project$Icon$P('m9 12 2 2 4-4')
	]);
var $elm$core$Tuple$second = function (_v0) {
	var y = _v0.b;
	return y;
};
var $elm$html$Html$Attributes$classList = function (classes) {
	return $elm$html$Html$Attributes$class(
		A2(
			$elm$core$String$join,
			' ',
			A2(
				$elm$core$List$map,
				$elm$core$Tuple$first,
				A2($elm$core$List$filter, $elm$core$Tuple$second, classes))));
};
var $elm$html$Html$header = _VirtualDom_node('header');
var $elm$html$Html$Attributes$title = $elm$html$Html$Attributes$stringProperty('title');
var $author$project$Icon$view = $author$project$Icon$viewSized(18);
var $author$project$Ui$iconBtn = F3(
	function (label, msg, icon) {
		return A2(
			$elm$html$Html$button,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('icon-btn'),
					$elm$html$Html$Attributes$type_('button'),
					$elm$html$Html$Events$onClick(msg),
					A2($elm$html$Html$Attributes$attribute, 'aria-label', label),
					$elm$html$Html$Attributes$title(label)
				]),
			_List_fromArray(
				[
					$author$project$Icon$view(icon)
				]));
	});
var $elm$html$Html$Attributes$id = $elm$html$Html$Attributes$stringProperty('id');
var $elm$html$Html$main_ = _VirtualDom_node('main');
var $elm$virtual_dom$VirtualDom$map = _VirtualDom_map;
var $elm$html$Html$map = $elm$virtual_dom$VirtualDom$map;
var $elm$svg$Svg$Attributes$points = _VirtualDom_attribute('points');
var $elm$svg$Svg$polygon = $elm$svg$Svg$trustedNode('polygon');
var $author$project$Beacon$tower = _List_fromArray(
	[
		A2(
		$elm$svg$Svg$polygon,
		_List_fromArray(
			[
				$elm$svg$Svg$Attributes$points('30,94 70,94 62,86 38,86'),
				$elm$svg$Svg$Attributes$class('lh-rock')
			]),
		_List_Nil),
		A2(
		$elm$svg$Svg$polygon,
		_List_fromArray(
			[
				$elm$svg$Svg$Attributes$points('40,86 60,86 56,38 44,38'),
				$elm$svg$Svg$Attributes$class('lh-tower')
			]),
		_List_Nil),
		A2(
		$elm$svg$Svg$polygon,
		_List_fromArray(
			[
				$elm$svg$Svg$Attributes$points('42.6,68 57.4,68 56.4,56 43.6,56'),
				$elm$svg$Svg$Attributes$class('lh-stripe')
			]),
		_List_Nil),
		A2(
		$elm$svg$Svg$rect,
		_List_fromArray(
			[
				$elm$svg$Svg$Attributes$x('41'),
				$elm$svg$Svg$Attributes$y('34'),
				$elm$svg$Svg$Attributes$width('18'),
				$elm$svg$Svg$Attributes$height('4'),
				$elm$svg$Svg$Attributes$rx('1'),
				$elm$svg$Svg$Attributes$class('lh-gallery')
			]),
		_List_Nil),
		A2(
		$elm$svg$Svg$rect,
		_List_fromArray(
			[
				$elm$svg$Svg$Attributes$x('44'),
				$elm$svg$Svg$Attributes$y('24'),
				$elm$svg$Svg$Attributes$width('12'),
				$elm$svg$Svg$Attributes$height('10'),
				$elm$svg$Svg$Attributes$rx('1.5'),
				$elm$svg$Svg$Attributes$class('lh-lamp')
			]),
		_List_Nil),
		A2(
		$elm$svg$Svg$polygon,
		_List_fromArray(
			[
				$elm$svg$Svg$Attributes$points('42,24 58,24 50,15'),
				$elm$svg$Svg$Attributes$class('lh-roof')
			]),
		_List_Nil)
	]);
var $author$project$Beacon$mark = A2(
	$elm$svg$Svg$svg,
	_List_fromArray(
		[
			$elm$svg$Svg$Attributes$class('brand-mark'),
			$elm$svg$Svg$Attributes$viewBox('0 0 100 100'),
			A2($elm$html$Html$Attributes$attribute, 'aria-hidden', 'true')
		]),
	A2(
		$elm$core$List$cons,
		A2(
			$elm$svg$Svg$polygon,
			_List_fromArray(
				[
					$elm$svg$Svg$Attributes$points('56,27 96,12 96,40'),
					$elm$svg$Svg$Attributes$class('lh-ray')
				]),
			_List_Nil),
		$author$project$Beacon$tower));
var $author$project$Icon$moon = _List_fromArray(
	[
		$author$project$Icon$P('M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z')
	]);
var $elm$html$Html$nav = _VirtualDom_node('nav');
var $author$project$Main$navIndex = function (route) {
	switch (route.$) {
		case 3:
			return 1;
		case 4:
			return 2;
		case 5:
			return 3;
		default:
			return 0;
	}
};
var $author$project$Icon$apps = _List_fromArray(
	[
		$author$project$Icon$P('M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z'),
		$author$project$Icon$P('m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65'),
		$author$project$Icon$P('m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65')
	]);
var $author$project$Icon$E = F4(
	function (a, b, c, d) {
		return {$: 3, a: a, b: b, c: c, d: d};
	});
var $author$project$Icon$backups = _List_fromArray(
	[
		A4($author$project$Icon$E, 12, 5, 9, 3),
		$author$project$Icon$P('M3 5v14a9 3 0 0 0 18 0V5'),
		$author$project$Icon$P('M3 12a9 3 0 0 0 18 0')
	]);
var $author$project$Icon$health = _List_fromArray(
	[
		$author$project$Icon$P('M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z'),
		$author$project$Icon$P('m9 12 2 2 4-4')
	]);
var $author$project$Main$navItems = _List_fromArray(
	[
		{ao: '/', aO: $author$project$Icon$apps, ap: 0, aq: 'Apps'},
		{ao: '/backups', aO: $author$project$Icon$backups, ap: 1, aq: 'Backups'},
		{ao: '/health', aO: $author$project$Icon$health, ap: 2, aq: 'Health'},
		{ao: '/settings', aO: $author$project$Icon$settings, ap: 3, aq: 'Settings'}
	]);
var $author$project$Icon$back = _List_fromArray(
	[
		$author$project$Icon$P('m15 18-6-6 6-6')
	]);
var $elm$html$Html$h1 = _VirtualDom_node('h1');
var $author$project$Ui$pageHead = function (o) {
	return A2(
		$elm$html$Html$div,
		_List_fromArray(
			[
				$elm$html$Html$Attributes$class('page-head')
			]),
		_List_fromArray(
			[
				function () {
				var _v0 = o.c5;
				if (!_v0.$) {
					var _v1 = _v0.a;
					var to = _v1.a;
					var label = _v1.b;
					return A2(
						$elm$html$Html$a,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('back'),
								$elm$html$Html$Attributes$href(to)
							]),
						_List_fromArray(
							[
								A2($author$project$Icon$viewSized, 16, $author$project$Icon$back),
								$elm$html$Html$text(label)
							]));
				} else {
					return $author$project$Ui$none;
				}
			}(),
				A2(
				$elm$html$Html$div,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('page-head-row')
					]),
				_List_fromArray(
					[
						A2(
						$elm$html$Html$div,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('page-head-main')
							]),
						_List_fromArray(
							[
								A2(
								$elm$html$Html$h1,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('page-title')
									]),
								o.eE),
								$elm$core$List$isEmpty(o.d$) ? $author$project$Ui$none : A2(
								$elm$html$Html$div,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('page-meta')
									]),
								o.d$)
							])),
						$elm$core$List$isEmpty(o.cY) ? $author$project$Ui$none : A2(
						$elm$html$Html$div,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('page-actions')
							]),
						o.cY)
					]))
			]));
};
var $author$project$Main$pageTitle = function (model) {
	var name = function () {
		var _v0 = model.ac;
		switch (_v0.$) {
			case 0:
				return 'Apps';
			case 1:
				var n = _v0.a;
				return n;
			case 2:
				var n = _v0.a;
				return n + ' deploy';
			case 3:
				return 'Backups';
			case 4:
				return 'Health';
			case 5:
				return 'Settings';
			default:
				return 'Not found';
		}
	}();
	return name + ' · litehouse';
};
var $author$project$Icon$sun = _List_fromArray(
	[
		A3($author$project$Icon$C, 12, 12, 4),
		$author$project$Icon$P('M12 2v2'),
		$author$project$Icon$P('M12 20v2'),
		$author$project$Icon$P('m4.93 4.93 1.41 1.41'),
		$author$project$Icon$P('m17.66 17.66 1.41 1.41'),
		$author$project$Icon$P('M2 12h2'),
		$author$project$Icon$P('M20 12h2'),
		$author$project$Icon$P('m6.34 17.66-1.41 1.41'),
		$author$project$Icon$P('m19.07 4.93-1.41 1.41')
	]);
var $author$project$Ui$vars = function (pairs) {
	return A2(
		$elm$html$Html$Attributes$attribute,
		'style',
		A2(
			$elm$core$String$join,
			';',
			A2(
				$elm$core$List$map,
				function (_v0) {
					var k = _v0.a;
					var v = _v0.b;
					return k + (':' + v);
				},
				pairs)));
};
var $author$project$Pages$App$Retry = {$: 41};
var $author$project$Pages$App$Arm = function (a) {
	return {$: 11, a: a};
};
var $author$project$Pages$App$Do = function (a) {
	return {$: 13, a: a};
};
var $author$project$Pages$App$Redeploy = 3;
var $elm$html$Html$Attributes$boolProperty = F2(
	function (key, bool) {
		return A2(
			_VirtualDom_property,
			key,
			$elm$json$Json$Encode$bool(bool));
	});
var $elm$html$Html$Attributes$disabled = $elm$html$Html$Attributes$boolProperty('disabled');
var $elm$core$String$words = _String_words;
var $author$project$Ui$btn = F3(
	function (kind, o, content) {
		return A2(
			$elm$html$Html$button,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class(
					'btn ' + A2(
						$elm$core$String$join,
						' ',
						A2(
							$elm$core$List$map,
							$elm$core$Basics$append('btn-'),
							$elm$core$String$words(kind)))),
					$elm$html$Html$Attributes$classList(
					_List_fromArray(
						[
							_Utils_Tuple2('busy', o.m)
						])),
					$elm$html$Html$Attributes$type_('button'),
					$elm$html$Html$Events$onClick(o._),
					$elm$html$Html$Attributes$disabled(o.v || o.m)
				]),
			content);
	});
var $author$project$Ui$confirm = function (o) {
	var isArmed = _Utils_eq(
		o.g,
		$elm$core$Maybe$Just(o.bM));
	return A2(
		$elm$html$Html$button,
		_Utils_ap(
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class(
					'btn confirm ' + A2(
						$elm$core$String$join,
						' ',
						A2(
							$elm$core$List$map,
							$elm$core$Basics$append('btn-'),
							$elm$core$String$words(o.br)))),
					$elm$html$Html$Attributes$classList(
					_List_fromArray(
						[
							_Utils_Tuple2('armed', isArmed)
						])),
					$elm$html$Html$Attributes$type_('button'),
					$elm$html$Html$Attributes$disabled(o.v),
					$elm$html$Html$Events$onClick(
					isArmed ? o.bt : o.bm(
						$elm$core$Maybe$Just(o.bM)))
				]),
			function () {
				var _v0 = _Utils_Tuple2(isArmed, o.bl);
				if ((!_v0.a) && (!_v0.b.$)) {
					var l = _v0.b.a;
					return _List_fromArray(
						[
							A2($elm$html$Html$Attributes$attribute, 'aria-label', l),
							$elm$html$Html$Attributes$title(l)
						]);
				} else {
					return _List_Nil;
				}
			}()),
		isArmed ? _List_fromArray(
			[
				A2(
				$elm$html$Html$span,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('confirm-label')
					]),
				_List_fromArray(
					[
						$elm$html$Html$text(o.bo)
					]))
			]) : o.aq);
};
var $author$project$Icon$deploy = _List_fromArray(
	[
		$author$project$Icon$P('M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24'),
		$author$project$Icon$P('M12 12v9'),
		$author$project$Icon$P('m16 16-4-4-4 4')
	]);
var $elm$core$Basics$neq = _Utils_notEqual;
var $author$project$Icon$play = _List_fromArray(
	[
		$author$project$Icon$P('M6 3.5v17a.5.5 0 0 0 .77.42l13-8.5a.5.5 0 0 0 0-.84l-13-8.5A.5.5 0 0 0 6 3.5Z')
	]);
var $author$project$Icon$restart = _List_fromArray(
	[
		$author$project$Icon$P('M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8'),
		$author$project$Icon$P('M21 3v5h-5')
	]);
var $author$project$Icon$R = F5(
	function (a, b, c, d, e) {
		return {$: 2, a: a, b: b, c: c, d: d, e: e};
	});
var $author$project$Icon$stop = _List_fromArray(
	[
		A5($author$project$Icon$R, 4, 4, 16, 16, 2)
	]);
var $author$project$Pages$App$actionBar = F2(
	function (model, app) {
		var is = function (a) {
			return _Utils_eq(
				model.m,
				$elm$core$Maybe$Just(a));
		};
		var busy = !_Utils_eq(model.m, $elm$core$Maybe$Nothing);
		return A2(
			$elm$html$Html$div,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('action-bar')
				]),
			_List_fromArray(
				[
					A3(
					$author$project$Ui$btn,
					'primary',
					{
						m: false,
						v: busy,
						_: $author$project$Pages$App$Do(2)
					},
					_List_fromArray(
						[
							A2(
							$elm$html$Html$span,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$classList(
									_List_fromArray(
										[
											_Utils_Tuple2(
											'spin',
											is(2))
										]))
								]),
							_List_fromArray(
								[
									A2($author$project$Icon$viewSized, 16, $author$project$Icon$restart)
								])),
							$elm$html$Html$text('Restart')
						])),
					A3(
					$author$project$Ui$btn,
					'outline',
					{
						m: false,
						v: busy || _Utils_eq(app.cg, $elm$core$Maybe$Nothing),
						_: $author$project$Pages$App$Do(3)
					},
					_List_fromArray(
						[
							A2(
							$elm$html$Html$span,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$classList(
									_List_fromArray(
										[
											_Utils_Tuple2(
											'lift',
											is(3))
										]))
								]),
							_List_fromArray(
								[
									A2($author$project$Icon$viewSized, 16, $author$project$Icon$deploy)
								])),
							$elm$html$Html$text(
							is(3) ? 'Deploying…' : 'Redeploy')
						])),
					(app.cH === 'running') ? $author$project$Ui$confirm(
					{
						bl: $elm$core$Maybe$Nothing,
						bm: $author$project$Pages$App$Arm,
						g: model.g,
						bo: 'Tap to stop',
						v: busy,
						bM: 'stop',
						br: 'outline',
						aq: _List_fromArray(
							[
								A2($author$project$Icon$viewSized, 16, $author$project$Icon$stop),
								$elm$html$Html$text('Stop')
							]),
						bt: $author$project$Pages$App$Do(1)
					}) : A3(
					$author$project$Ui$btn,
					'outline',
					{
						m: is(0),
						v: busy,
						_: $author$project$Pages$App$Do(0)
					},
					_List_fromArray(
						[
							A2($author$project$Icon$viewSized, 16, $author$project$Icon$play),
							$elm$html$Html$text('Start')
						]))
				]));
	});
var $author$project$Pages$App$Choose = function (a) {
	return {$: 16, a: a};
};
var $author$project$Pages$App$RetryBackups = {$: 19};
var $elm$core$Basics$ge = _Utils_ge;
var $elm$core$Basics$modBy = _Basics_modBy;
var $elm$core$Basics$round = _Basics_round;
var $author$project$Format$oneDecimal = function (v) {
	var tenths = $elm$core$Basics$round(v * 10);
	return $elm$core$String$fromInt((tenths / 10) | 0) + ('.' + $elm$core$String$fromInt(
		A2($elm$core$Basics$modBy, 10, tenths)));
};
var $author$project$Format$bytes = function (n) {
	var go = F2(
		function (value, units) {
			go:
			while (true) {
				if (units.b) {
					if (!units.b.b) {
						var u = units.a;
						return _Utils_Tuple2(value, u);
					} else {
						var u = units.a;
						var rest = units.b;
						if (value >= 1024) {
							var $temp$value = value / 1024,
								$temp$units = rest;
							value = $temp$value;
							units = $temp$units;
							continue go;
						} else {
							return _Utils_Tuple2(value, u);
						}
					}
				} else {
					return _Utils_Tuple2(value, 'B');
				}
			}
		});
	var _v1 = A2(
		go,
		n,
		_List_fromArray(
			['B', 'KB', 'MB', 'GB', 'TB']));
	var v = _v1.a;
	var unit = _v1.b;
	return (unit === 'B') ? ($elm$core$String$fromInt(
		$elm$core$Basics$round(v)) + ' B') : ($author$project$Format$oneDecimal(v) + (' ' + unit));
};
var $author$project$Ui$chip = F2(
	function (tone, label) {
		return A2(
			$elm$html$Html$span,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('chip ' + tone)
				]),
			_List_fromArray(
				[
					$elm$html$Html$text(label)
				]));
	});
var $author$project$Pages$App$RollBack = function (a) {
	return {$: 17, a: a};
};
var $elm$html$Html$code = _VirtualDom_node('code');
var $author$project$Format$civilFromDays = function (days) {
	var z = days + 719468;
	var era = $elm$core$Basics$floor(z / 146097);
	var doe = z - (era * 146097);
	var yoe = ((((doe - ((doe / 1460) | 0)) + ((doe / 36524) | 0)) - ((doe / 146096) | 0)) / 365) | 0;
	var doy = doe - (((365 * yoe) + ((yoe / 4) | 0)) - ((yoe / 100) | 0));
	var mp = (((5 * doy) + 2) / 153) | 0;
	var m = (mp < 10) ? (mp + 3) : (mp - 9);
	var y = yoe + (era * 400);
	var d = (doy - ((((153 * mp) + 2) / 5) | 0)) + 1;
	return _Utils_Tuple3(
		(m <= 2) ? (y + 1) : y,
		m,
		d);
};
var $author$project$Format$daysFromCivil = F3(
	function (y, m, d) {
		var y2 = (m <= 2) ? (y - 1) : y;
		var mp = A2($elm$core$Basics$modBy, 12, m + 9);
		var era = $elm$core$Basics$floor(y2 / 400);
		var yoe = y2 - (era * 400);
		var doy = (((((153 * mp) + 2) / 5) | 0) + d) - 1;
		var doe = (((yoe * 365) + ((yoe / 4) | 0)) - ((yoe / 100) | 0)) + doy;
		return ((era * 146097) + doe) - 719468;
	});
var $author$project$Format$monthNumberName = function (n) {
	switch (n) {
		case 1:
			return 'Jan';
		case 2:
			return 'Feb';
		case 3:
			return 'Mar';
		case 4:
			return 'Apr';
		case 5:
			return 'May';
		case 6:
			return 'Jun';
		case 7:
			return 'Jul';
		case 8:
			return 'Aug';
		case 9:
			return 'Sep';
		case 10:
			return 'Oct';
		case 11:
			return 'Nov';
		default:
			return 'Dec';
	}
};
var $elm$time$Time$posixToMillis = function (_v0) {
	var millis = _v0;
	return millis;
};
var $author$project$Format$weekdayName = function (n) {
	var _v0 = A2($elm$core$Basics$modBy, 7, n);
	switch (_v0) {
		case 0:
			return 'Sun';
		case 1:
			return 'Mon';
		case 2:
			return 'Tue';
		case 3:
			return 'Wed';
		case 4:
			return 'Thu';
		case 5:
			return 'Fri';
		default:
			return 'Sat';
	}
};
var $author$project$Format$day = F2(
	function (now, date) {
		var _v0 = A2(
			$elm$core$List$map,
			$elm$core$String$toInt,
			A2($elm$core$String$split, '-', date));
		if ((((((_v0.b && (!_v0.a.$)) && _v0.b.b) && (!_v0.b.a.$)) && _v0.b.b.b) && (!_v0.b.b.a.$)) && (!_v0.b.b.b.b)) {
			var y = _v0.a.a;
			var _v1 = _v0.b;
			var m = _v1.a.a;
			var _v2 = _v1.b;
			var d = _v2.a.a;
			var days = A3($author$project$Format$daysFromCivil, y, m, d);
			var _v3 = $author$project$Format$civilFromDays(
				($elm$time$Time$posixToMillis(now) / 86400000) | 0);
			var thisYear = _v3.a;
			return $author$project$Format$weekdayName(days + 4) + (', ' + ($author$project$Format$monthNumberName(m) + (' ' + ($elm$core$String$fromInt(d) + (_Utils_eq(y, thisYear) ? '' : (', ' + $elm$core$String$fromInt(y)))))));
		} else {
			return date;
		}
	});
var $author$project$Ui$hint = $elm$html$Html$p(
	_List_fromArray(
		[
			$elm$html$Html$Attributes$class('hint')
		]));
var $author$project$Icon$history = _List_fromArray(
	[
		$author$project$Icon$P('M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8'),
		$author$project$Icon$P('M3 3v5h5'),
		$author$project$Icon$P('M12 7v5l4 2')
	]);
var $elm$html$Html$li = _VirtualDom_node('li');
var $elm$html$Html$ul = _VirtualDom_node('ul');
var $author$project$Pages$App$confirmRollback = F5(
	function (ctx, model, app, b, isToday) {
		return A2(
			$elm$html$Html$div,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('confirm-panel')
				]),
			_List_fromArray(
				[
					A2(
					$elm$html$Html$p,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('strong')
						]),
					_List_fromArray(
						[
							$elm$html$Html$text(
							'Roll ' + (app.cm + (' back to ' + (A2($author$project$Format$day, ctx.Z, b.dk) + '?'))))
						])),
					A2(
					$elm$html$Html$ul,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('bullets')
						]),
					_List_fromArray(
						[
							A2(
							$elm$html$Html$li,
							_List_Nil,
							_List_fromArray(
								[
									$elm$html$Html$text('Everything in '),
									A2(
									$elm$html$Html$code,
									_List_Nil,
									_List_fromArray(
										[
											$elm$html$Html$text('/data')
										])),
									$elm$html$Html$text(' is replaced with this backup.'),
									A2(
									$author$project$Ui$viewIf,
									!isToday,
									$elm$html$Html$text(' The current data is saved as today\'s backup first, so you can roll forward again.'))
								])),
							A2(
							$author$project$Ui$viewIf,
							isToday,
							A2(
								$elm$html$Html$li,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('bad-text')
									]),
								_List_fromArray(
									[
										$elm$html$Html$text('This is today\'s backup, so no copy of the current data is kept.')
									]))),
							A2(
							$elm$html$Html$li,
							_List_Nil,
							_List_fromArray(
								[
									$elm$html$Html$text(
									(app.cH === 'stopped') ? 'The app is stopped and stays stopped.' : 'The app is down for a moment while its data is swapped.')
								])),
							A2(
							$elm$html$Html$li,
							_List_Nil,
							_List_fromArray(
								[
									$elm$html$Html$text('Files in '),
									A2(
									$elm$html$Html$code,
									_List_Nil,
									_List_fromArray(
										[
											$elm$html$Html$text('/data/blobs')
										])),
									$elm$html$Html$text(' are left as they are.')
								]))
						])),
					A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('button-row')
						]),
					_List_fromArray(
						[
							A3(
							$author$project$Ui$btn,
							'danger',
							{
								m: model.ab,
								v: false,
								_: $author$project$Pages$App$RollBack(b.dk)
							},
							_List_fromArray(
								[
									A2($author$project$Icon$viewSized, 16, $author$project$Icon$history),
									$elm$html$Html$text('Roll back')
								])),
							A3(
							$author$project$Ui$btn,
							'ghost',
							{
								m: false,
								v: model.ab,
								_: $author$project$Pages$App$Choose($elm$core$Maybe$Nothing)
							},
							_List_fromArray(
								[
									$elm$html$Html$text('Cancel')
								]))
						])),
					A2(
					$author$project$Ui$viewIf,
					model.ab,
					$author$project$Ui$hint(
						_List_fromArray(
							[
								$elm$html$Html$text('Downloading the backup and swapping data. This can take a minute; keep this page open.')
							])))
				]));
	});
var $author$project$Ui$empty = function (message) {
	return A2(
		$elm$html$Html$p,
		_List_fromArray(
			[
				$elm$html$Html$Attributes$class('empty')
			]),
		_List_fromArray(
			[
				$elm$html$Html$text(message)
			]));
};
var $author$project$Icon$alert = _List_fromArray(
	[
		$author$project$Icon$P('m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3'),
		$author$project$Icon$P('M12 9v4'),
		$author$project$Icon$P('M12 17h.01')
	]);
var $author$project$Ui$errorNote = F3(
	function (what, err, retry) {
		return A2(
			$elm$html$Html$div,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('error-note'),
					A2($elm$html$Html$Attributes$attribute, 'role', 'alert')
				]),
			_List_fromArray(
				[
					A2($author$project$Icon$viewSized, 18, $author$project$Icon$alert),
					A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('grow')
						]),
					_List_fromArray(
						[
							A2(
							$elm$html$Html$p,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('strong')
								]),
							_List_fromArray(
								[
									$elm$html$Html$text('Couldn\'t load ' + what)
								])),
							A2(
							$elm$html$Html$p,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('small')
								]),
							_List_fromArray(
								[
									$elm$html$Html$text(
									$author$project$Api$errorText(err))
								]))
						])),
					function () {
					if (!retry.$) {
						var msg = retry.a;
						return A2(
							$elm$html$Html$button,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('btn btn-ghost btn-sm'),
									$elm$html$Html$Attributes$type_('button'),
									$elm$html$Html$Events$onClick(msg)
								]),
							_List_fromArray(
								[
									$elm$html$Html$text('Retry')
								]));
					} else {
						return $author$project$Ui$none;
					}
				}()
				]));
	});
var $elm$html$Html$h2 = _VirtualDom_node('h2');
var $elm$html$Html$section = _VirtualDom_node('section');
var $author$project$Ui$section = F2(
	function (o, body) {
		return A2(
			$elm$html$Html$section,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('block')
				]),
			_List_fromArray(
				[
					A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('block-head')
						]),
					_List_fromArray(
						[
							A2(
							$elm$html$Html$h2,
							_List_Nil,
							_List_fromArray(
								[
									$elm$html$Html$text(o.eE)
								])),
							A2($elm$core$Maybe$withDefault, $author$project$Ui$none, o.y)
						])),
					A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$classList(
							_List_fromArray(
								[
									_Utils_Tuple2('card', true),
									_Utils_Tuple2('flush', o.A)
								]))
						]),
					body)
				]));
	});
var $author$project$Ui$skeleton = function (height) {
	return A2(
		$elm$html$Html$div,
		_List_fromArray(
			[
				$elm$html$Html$Attributes$class('skeleton'),
				$author$project$Ui$vars(
				_List_fromArray(
					[
						_Utils_Tuple2('height', height)
					])),
				A2($elm$html$Html$Attributes$attribute, 'aria-hidden', 'true')
			]),
		_List_Nil);
};
var $elm$core$Basics$min = F2(
	function (x, y) {
		return (_Utils_cmp(x, y) < 0) ? x : y;
	});
var $author$project$Ui$stagger = function (n) {
	return $author$project$Ui$vars(
		_List_fromArray(
			[
				_Utils_Tuple2(
				'--i',
				$elm$core$String$fromInt(
					A2($elm$core$Basics$min, n, 12)))
			]));
};
var $author$project$Ui$skeletonRows = function (n) {
	return A2(
		$elm$html$Html$div,
		_List_fromArray(
			[
				$elm$html$Html$Attributes$class('skeleton-rows'),
				A2($elm$html$Html$Attributes$attribute, 'aria-label', 'Loading')
			]),
		A2(
			$elm$core$List$map,
			function (i) {
				return A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('skeleton-row'),
							$author$project$Ui$stagger(i)
						]),
					_List_fromArray(
						[
							$author$project$Ui$skeleton('14px'),
							$author$project$Ui$skeleton('10px')
						]));
			},
			A2($elm$core$List$range, 0, n - 1)));
};
var $author$project$Format$monthName = function (m) {
	switch (m) {
		case 0:
			return 'Jan';
		case 1:
			return 'Feb';
		case 2:
			return 'Mar';
		case 3:
			return 'Apr';
		case 4:
			return 'May';
		case 5:
			return 'Jun';
		case 6:
			return 'Jul';
		case 7:
			return 'Aug';
		case 8:
			return 'Sep';
		case 9:
			return 'Oct';
		case 10:
			return 'Nov';
		default:
			return 'Dec';
	}
};
var $elm$core$String$cons = _String_cons;
var $elm$core$String$fromChar = function (_char) {
	return A2($elm$core$String$cons, _char, '');
};
var $elm$core$Bitwise$and = _Bitwise_and;
var $elm$core$Bitwise$shiftRightBy = _Bitwise_shiftRightBy;
var $elm$core$String$repeatHelp = F3(
	function (n, chunk, result) {
		return (n <= 0) ? result : A3(
			$elm$core$String$repeatHelp,
			n >> 1,
			_Utils_ap(chunk, chunk),
			(!(n & 1)) ? result : _Utils_ap(result, chunk));
	});
var $elm$core$String$repeat = F2(
	function (n, chunk) {
		return A3($elm$core$String$repeatHelp, n, chunk, '');
	});
var $elm$core$String$padLeft = F3(
	function (n, _char, string) {
		return _Utils_ap(
			A2(
				$elm$core$String$repeat,
				n - $elm$core$String$length(string),
				$elm$core$String$fromChar(_char)),
			string);
	});
var $author$project$Format$pad2 = function (n) {
	return A3(
		$elm$core$String$padLeft,
		2,
		'0',
		$elm$core$String$fromInt(n));
};
var $elm$core$String$endsWith = _String_endsWith;
var $elm$core$String$fromList = _String_fromList;
var $elm$core$Basics$negate = function (n) {
	return -n;
};
var $elm$core$String$padRight = F3(
	function (n, _char, string) {
		return _Utils_ap(
			string,
			A2(
				$elm$core$String$repeat,
				n - $elm$core$String$length(string),
				$elm$core$String$fromChar(_char)));
	});
var $elm$core$String$right = F2(
	function (n, string) {
		return (n < 1) ? '' : A3(
			$elm$core$String$slice,
			-n,
			$elm$core$String$length(string),
			string);
	});
var $elm$core$List$takeReverse = F3(
	function (n, list, kept) {
		takeReverse:
		while (true) {
			if (n <= 0) {
				return kept;
			} else {
				if (!list.b) {
					return kept;
				} else {
					var x = list.a;
					var xs = list.b;
					var $temp$n = n - 1,
						$temp$list = xs,
						$temp$kept = A2($elm$core$List$cons, x, kept);
					n = $temp$n;
					list = $temp$list;
					kept = $temp$kept;
					continue takeReverse;
				}
			}
		}
	});
var $elm$core$List$takeTailRec = F2(
	function (n, list) {
		return $elm$core$List$reverse(
			A3($elm$core$List$takeReverse, n, list, _List_Nil));
	});
var $elm$core$List$takeFast = F3(
	function (ctr, n, list) {
		if (n <= 0) {
			return _List_Nil;
		} else {
			var _v0 = _Utils_Tuple2(n, list);
			_v0$1:
			while (true) {
				_v0$5:
				while (true) {
					if (!_v0.b.b) {
						return list;
					} else {
						if (_v0.b.b.b) {
							switch (_v0.a) {
								case 1:
									break _v0$1;
								case 2:
									var _v2 = _v0.b;
									var x = _v2.a;
									var _v3 = _v2.b;
									var y = _v3.a;
									return _List_fromArray(
										[x, y]);
								case 3:
									if (_v0.b.b.b.b) {
										var _v4 = _v0.b;
										var x = _v4.a;
										var _v5 = _v4.b;
										var y = _v5.a;
										var _v6 = _v5.b;
										var z = _v6.a;
										return _List_fromArray(
											[x, y, z]);
									} else {
										break _v0$5;
									}
								default:
									if (_v0.b.b.b.b && _v0.b.b.b.b.b) {
										var _v7 = _v0.b;
										var x = _v7.a;
										var _v8 = _v7.b;
										var y = _v8.a;
										var _v9 = _v8.b;
										var z = _v9.a;
										var _v10 = _v9.b;
										var w = _v10.a;
										var tl = _v10.b;
										return (ctr > 1000) ? A2(
											$elm$core$List$cons,
											x,
											A2(
												$elm$core$List$cons,
												y,
												A2(
													$elm$core$List$cons,
													z,
													A2(
														$elm$core$List$cons,
														w,
														A2($elm$core$List$takeTailRec, n - 4, tl))))) : A2(
											$elm$core$List$cons,
											x,
											A2(
												$elm$core$List$cons,
												y,
												A2(
													$elm$core$List$cons,
													z,
													A2(
														$elm$core$List$cons,
														w,
														A3($elm$core$List$takeFast, ctr + 1, n - 4, tl)))));
									} else {
										break _v0$5;
									}
							}
						} else {
							if (_v0.a === 1) {
								break _v0$1;
							} else {
								break _v0$5;
							}
						}
					}
				}
				return list;
			}
			var _v1 = _v0.b;
			var x = _v1.a;
			return _List_fromArray(
				[x]);
		}
	});
var $elm$core$List$take = F2(
	function (n, list) {
		return A3($elm$core$List$takeFast, 0, n, list);
	});
var $elm$core$String$foldr = _String_foldr;
var $elm$core$String$toList = function (string) {
	return A3($elm$core$String$foldr, $elm$core$List$cons, _List_Nil, string);
};
var $author$project$Format$parseTime = function (s) {
	var _int = F2(
		function (a, b) {
			return $elm$core$String$toInt(
				A3($elm$core$String$slice, a, b, s));
		});
	var _v0 = _Utils_Tuple2(
		_Utils_Tuple3(
			A2(_int, 0, 4),
			A2(_int, 5, 7),
			A2(_int, 8, 10)),
		_Utils_Tuple3(
			A2(_int, 11, 13),
			A2(_int, 14, 16),
			A2(_int, 17, 19)));
	if ((((((!_v0.a.a.$) && (!_v0.a.b.$)) && (!_v0.a.c.$)) && (!_v0.b.a.$)) && (!_v0.b.b.$)) && (!_v0.b.c.$)) {
		var _v1 = _v0.a;
		var y = _v1.a.a;
		var mo = _v1.b.a;
		var d = _v1.c.a;
		var _v2 = _v0.b;
		var h = _v2.a.a;
		var mi = _v2.b.a;
		var sec = _v2.c.a;
		var zone = A2($elm$core$String$right, 6, s);
		var rest = A2($elm$core$String$dropLeft, 19, s);
		var offsetMins = function () {
			if (A2($elm$core$String$endsWith, 'Z', s)) {
				return 0;
			} else {
				if (A2($elm$core$String$startsWith, '+', zone) || A2($elm$core$String$startsWith, '-', zone)) {
					var _v3 = _Utils_Tuple2(
						$elm$core$String$toInt(
							A3($elm$core$String$slice, 1, 3, zone)),
						$elm$core$String$toInt(
							A3($elm$core$String$slice, 4, 6, zone)));
					if ((!_v3.a.$) && (!_v3.b.$)) {
						var oh = _v3.a.a;
						var om = _v3.b.a;
						return (A2($elm$core$String$startsWith, '-', zone) ? (-1) : 1) * ((oh * 60) + om);
					} else {
						return 0;
					}
				} else {
					return 0;
				}
			}
		}();
		var fracDigits = A2($elm$core$String$startsWith, '.', rest) ? $elm$core$String$fromList(
			A2(
				$elm$core$List$take,
				3,
				A2(
					$elm$core$List$filter,
					$elm$core$Char$isDigit,
					$elm$core$String$toList(
						A2($elm$core$String$dropLeft, 1, rest))))) : '';
		var millis = $elm$core$String$isEmpty(fracDigits) ? 0 : A2(
			$elm$core$Maybe$withDefault,
			0,
			$elm$core$String$toInt(
				A3($elm$core$String$padRight, 3, '0', fracDigits)));
		return $elm$core$Maybe$Just(
			((((((A3($author$project$Format$daysFromCivil, y, mo, d) * 86400) + (h * 3600)) + (mi * 60)) + sec) - (offsetMins * 60)) * 1000) + millis);
	} else {
		return $elm$core$Maybe$Nothing;
	}
};
var $elm$time$Time$flooredDiv = F2(
	function (numerator, denominator) {
		return $elm$core$Basics$floor(numerator / denominator);
	});
var $elm$time$Time$toAdjustedMinutesHelp = F3(
	function (defaultOffset, posixMinutes, eras) {
		toAdjustedMinutesHelp:
		while (true) {
			if (!eras.b) {
				return posixMinutes + defaultOffset;
			} else {
				var era = eras.a;
				var olderEras = eras.b;
				if (_Utils_cmp(era.bV, posixMinutes) < 0) {
					return posixMinutes + era.cr;
				} else {
					var $temp$defaultOffset = defaultOffset,
						$temp$posixMinutes = posixMinutes,
						$temp$eras = olderEras;
					defaultOffset = $temp$defaultOffset;
					posixMinutes = $temp$posixMinutes;
					eras = $temp$eras;
					continue toAdjustedMinutesHelp;
				}
			}
		}
	});
var $elm$time$Time$toAdjustedMinutes = F2(
	function (_v0, time) {
		var defaultOffset = _v0.a;
		var eras = _v0.b;
		return A3(
			$elm$time$Time$toAdjustedMinutesHelp,
			defaultOffset,
			A2(
				$elm$time$Time$flooredDiv,
				$elm$time$Time$posixToMillis(time),
				60000),
			eras);
	});
var $elm$time$Time$toCivil = function (minutes) {
	var rawDay = A2($elm$time$Time$flooredDiv, minutes, 60 * 24) + 719468;
	var era = (((rawDay >= 0) ? rawDay : (rawDay - 146096)) / 146097) | 0;
	var dayOfEra = rawDay - (era * 146097);
	var yearOfEra = ((((dayOfEra - ((dayOfEra / 1460) | 0)) + ((dayOfEra / 36524) | 0)) - ((dayOfEra / 146096) | 0)) / 365) | 0;
	var dayOfYear = dayOfEra - (((365 * yearOfEra) + ((yearOfEra / 4) | 0)) - ((yearOfEra / 100) | 0));
	var mp = (((5 * dayOfYear) + 2) / 153) | 0;
	var month = mp + ((mp < 10) ? 3 : (-9));
	var year = yearOfEra + (era * 400);
	return {
		b4: (dayOfYear - ((((153 * mp) + 2) / 5) | 0)) + 1,
		cl: month,
		cW: year + ((month <= 2) ? 1 : 0)
	};
};
var $elm$time$Time$toDay = F2(
	function (zone, time) {
		return $elm$time$Time$toCivil(
			A2($elm$time$Time$toAdjustedMinutes, zone, time)).b4;
	});
var $elm$time$Time$toHour = F2(
	function (zone, time) {
		return A2(
			$elm$core$Basics$modBy,
			24,
			A2(
				$elm$time$Time$flooredDiv,
				A2($elm$time$Time$toAdjustedMinutes, zone, time),
				60));
	});
var $elm$time$Time$toMinute = F2(
	function (zone, time) {
		return A2(
			$elm$core$Basics$modBy,
			60,
			A2($elm$time$Time$toAdjustedMinutes, zone, time));
	});
var $elm$time$Time$Apr = 3;
var $elm$time$Time$Aug = 7;
var $elm$time$Time$Dec = 11;
var $elm$time$Time$Feb = 1;
var $elm$time$Time$Jan = 0;
var $elm$time$Time$Jul = 6;
var $elm$time$Time$Jun = 5;
var $elm$time$Time$Mar = 2;
var $elm$time$Time$May = 4;
var $elm$time$Time$Nov = 10;
var $elm$time$Time$Oct = 9;
var $elm$time$Time$Sep = 8;
var $elm$time$Time$toMonth = F2(
	function (zone, time) {
		var _v0 = $elm$time$Time$toCivil(
			A2($elm$time$Time$toAdjustedMinutes, zone, time)).cl;
		switch (_v0) {
			case 1:
				return 0;
			case 2:
				return 1;
			case 3:
				return 2;
			case 4:
				return 3;
			case 5:
				return 4;
			case 6:
				return 5;
			case 7:
				return 6;
			case 8:
				return 7;
			case 9:
				return 8;
			case 10:
				return 9;
			case 11:
				return 10;
			default:
				return 11;
		}
	});
var $elm$time$Time$toYear = F2(
	function (zone, time) {
		return $elm$time$Time$toCivil(
			A2($elm$time$Time$toAdjustedMinutes, zone, time)).cW;
	});
var $author$project$Format$absolute = F2(
	function (zone, stamp) {
		var _v0 = $author$project$Format$parseTime(stamp);
		if (_v0.$ === 1) {
			return stamp;
		} else {
			var t = _v0.a;
			var p = $elm$time$Time$millisToPosix(t);
			var h = A2($elm$time$Time$toHour, zone, p);
			var h12 = (!A2($elm$core$Basics$modBy, 12, h)) ? 12 : A2($elm$core$Basics$modBy, 12, h);
			return $author$project$Format$monthName(
				A2($elm$time$Time$toMonth, zone, p)) + (' ' + ($elm$core$String$fromInt(
				A2($elm$time$Time$toDay, zone, p)) + (', ' + ($elm$core$String$fromInt(
				A2($elm$time$Time$toYear, zone, p)) + (', ' + ($elm$core$String$fromInt(h12) + (':' + ($author$project$Format$pad2(
				A2($elm$time$Time$toMinute, zone, p)) + ((h < 12) ? ' AM' : ' PM')))))))));
		}
	});
var $author$project$Format$relative = F2(
	function (now, stamp) {
		var _v0 = $author$project$Format$parseTime(stamp);
		if (_v0.$ === 1) {
			return stamp;
		} else {
			var t = _v0.a;
			var secs = A2(
				$elm$core$Basics$max,
				0,
				(($elm$time$Time$posixToMillis(now) - t) / 1000) | 0);
			return (secs < 60) ? 'just now' : ((secs < 3600) ? ($elm$core$String$fromInt((secs / 60) | 0) + 'm ago') : ((secs < 86400) ? ($elm$core$String$fromInt((secs / 3600) | 0) + 'h ago') : ($elm$core$String$fromInt((secs / 86400) | 0) + 'd ago')));
		}
	});
var $elm$html$Html$time = _VirtualDom_node('time');
var $author$project$Ui$time = F2(
	function (ctx, stamp) {
		return A2(
			$elm$html$Html$time,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$title(
					A2($author$project$Format$absolute, ctx.cX, stamp)),
					A2($elm$html$Html$Attributes$attribute, 'datetime', stamp)
				]),
			_List_fromArray(
				[
					$elm$html$Html$text(
					A2($author$project$Format$relative, ctx.Z, stamp))
				]));
	});
var $author$project$Format$todayUtc = function (now) {
	var _v0 = $author$project$Format$civilFromDays(
		($elm$time$Time$posixToMillis(now) / 86400000) | 0);
	var y = _v0.a;
	var m = _v0.b;
	var d = _v0.c;
	return $elm$core$String$fromInt(y) + ('-' + ($author$project$Format$pad2(m) + ('-' + $author$project$Format$pad2(d))));
};
var $author$project$Pages$App$backupsSection = F3(
	function (ctx, model, app) {
		var today = $author$project$Format$todayUtc(ctx.Z);
		return A2(
			$author$project$Ui$section,
			{y: $elm$core$Maybe$Nothing, A: true, eE: 'Backups'},
			_List_fromArray(
				[
					function () {
					var _v0 = model.a5;
					switch (_v0.$) {
						case 0:
							return $author$project$Ui$skeletonRows(3);
						case 2:
							var e = _v0.a;
							return A2(
								$elm$html$Html$div,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('pad')
									]),
								_List_fromArray(
									[
										A3(
										$author$project$Ui$errorNote,
										'backups',
										e,
										$elm$core$Maybe$Just($author$project$Pages$App$RetryBackups)),
										A2(
										$author$project$Ui$viewIf,
										A2(
											$elm$core$String$contains,
											'S3',
											$author$project$Api$errorText(e)),
										$author$project$Ui$hint(
											_List_fromArray(
												[
													$elm$html$Html$text('Set up S3 on the '),
													A2(
													$elm$html$Html$a,
													_List_fromArray(
														[
															$elm$html$Html$Attributes$href('/settings')
														]),
													_List_fromArray(
														[
															$elm$html$Html$text('Settings')
														])),
													$elm$html$Html$text(' page to start daily backups.')
												])))
									]));
						default:
							if (!_v0.a.b) {
								return $author$project$Ui$empty('No backups yet. The first one runs within a day of the app\'s first deploy.');
							} else {
								var bs = _v0.a;
								return A2(
									$elm$html$Html$ul,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('rows')
										]),
									A2(
										$elm$core$List$indexedMap,
										F2(
											function (i, b) {
												var open = _Utils_eq(
													model.a7,
													$elm$core$Maybe$Just(b.dk));
												return A2(
													$elm$html$Html$li,
													_List_fromArray(
														[
															$elm$html$Html$Attributes$class('row stacked'),
															$elm$html$Html$Attributes$classList(
															_List_fromArray(
																[
																	_Utils_Tuple2('open', open)
																])),
															$author$project$Ui$stagger(i)
														]),
													_List_fromArray(
														[
															A2(
															$elm$html$Html$div,
															_List_fromArray(
																[
																	$elm$html$Html$Attributes$class('row-main static')
																]),
															_List_fromArray(
																[
																	A2(
																	$elm$html$Html$div,
																	_List_fromArray(
																		[
																			$elm$html$Html$Attributes$class('grow')
																		]),
																	_List_fromArray(
																		[
																			A2(
																			$elm$html$Html$div,
																			_List_fromArray(
																				[
																					$elm$html$Html$Attributes$class('row-title')
																				]),
																			_List_fromArray(
																				[
																					A2(
																					$elm$html$Html$strong,
																					_List_Nil,
																					_List_fromArray(
																						[
																							$elm$html$Html$text(
																							A2($author$project$Format$day, ctx.Z, b.dk))
																						])),
																					A2(
																					$author$project$Ui$viewIf,
																					_Utils_eq(b.dk, today),
																					A2($author$project$Ui$chip, 'outline', 'today')),
																					A2(
																					$author$project$Ui$viewIf,
																					(!i) && (!_Utils_eq(b.dk, today)),
																					A2($author$project$Ui$chip, 'outline', 'latest'))
																				])),
																			A2(
																			$elm$html$Html$div,
																			_List_fromArray(
																				[
																					$elm$html$Html$Attributes$class('row-sub')
																				]),
																			_List_fromArray(
																				[
																					$elm$html$Html$text(
																					$author$project$Format$bytes(b.cF)),
																					function () {
																					var _v1 = b.dT;
																					if (!_v1.$) {
																						var t = _v1.a;
																						return A2(
																							$elm$html$Html$span,
																							_List_Nil,
																							_List_fromArray(
																								[
																									$elm$html$Html$text(' · taken '),
																									A2($author$project$Ui$time, ctx, t)
																								]));
																					} else {
																						return $author$project$Ui$none;
																					}
																				}()
																				]))
																		])),
																	A2(
																	$author$project$Ui$viewIf,
																	!open,
																	A3(
																		$author$project$Ui$btn,
																		'outline sm',
																		{
																			m: false,
																			v: model.ab,
																			_: $author$project$Pages$App$Choose(
																				$elm$core$Maybe$Just(b.dk))
																		},
																		_List_fromArray(
																			[
																				A2($author$project$Icon$viewSized, 15, $author$project$Icon$history),
																				$elm$html$Html$text('Restore')
																			])))
																])),
															A2(
															$author$project$Ui$viewIf,
															open,
															A5(
																$author$project$Pages$App$confirmRollback,
																ctx,
																model,
																app,
																b,
																_Utils_eq(b.dk, today)))
														]));
											}),
										bs));
							}
					}
				}(),
					A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('card-foot')
						]),
					_List_fromArray(
						[
							$author$project$Ui$hint(
							_List_fromArray(
								[
									$elm$html$Html$text('Snapshots of /data taken daily (UTC) and kept for 14 days.')
								]))
						]))
				]));
	});
var $author$project$Pages$App$DeleteApp = {$: 39};
var $author$project$Pages$App$Typed = function (a) {
	return {$: 38, a: a};
};
var $elm$html$Html$Attributes$autocomplete = function (bool) {
	return A2(
		$elm$html$Html$Attributes$stringProperty,
		'autocomplete',
		bool ? 'on' : 'off');
};
var $elm$html$Html$input = _VirtualDom_node('input');
var $elm$html$Html$Events$alwaysStop = function (x) {
	return _Utils_Tuple2(x, true);
};
var $elm$virtual_dom$VirtualDom$MayStopPropagation = function (a) {
	return {$: 1, a: a};
};
var $elm$html$Html$Events$stopPropagationOn = F2(
	function (event, decoder) {
		return A2(
			$elm$virtual_dom$VirtualDom$on,
			event,
			$elm$virtual_dom$VirtualDom$MayStopPropagation(decoder));
	});
var $elm$json$Json$Decode$at = F2(
	function (fields, decoder) {
		return A3($elm$core$List$foldr, $elm$json$Json$Decode$field, decoder, fields);
	});
var $elm$html$Html$Events$targetValue = A2(
	$elm$json$Json$Decode$at,
	_List_fromArray(
		['target', 'value']),
	$elm$json$Json$Decode$string);
var $elm$html$Html$Events$onInput = function (tagger) {
	return A2(
		$elm$html$Html$Events$stopPropagationOn,
		'input',
		A2(
			$elm$json$Json$Decode$map,
			$elm$html$Html$Events$alwaysStop,
			A2($elm$json$Json$Decode$map, tagger, $elm$html$Html$Events$targetValue)));
};
var $elm$html$Html$Events$alwaysPreventDefault = function (msg) {
	return _Utils_Tuple2(msg, true);
};
var $elm$virtual_dom$VirtualDom$MayPreventDefault = function (a) {
	return {$: 2, a: a};
};
var $elm$html$Html$Events$preventDefaultOn = F2(
	function (event, decoder) {
		return A2(
			$elm$virtual_dom$VirtualDom$on,
			event,
			$elm$virtual_dom$VirtualDom$MayPreventDefault(decoder));
	});
var $elm$html$Html$Events$onSubmit = function (msg) {
	return A2(
		$elm$html$Html$Events$preventDefaultOn,
		'submit',
		A2(
			$elm$json$Json$Decode$map,
			$elm$html$Html$Events$alwaysPreventDefault,
			$elm$json$Json$Decode$succeed(msg)));
};
var $elm$html$Html$Attributes$placeholder = $elm$html$Html$Attributes$stringProperty('placeholder');
var $elm$html$Html$Attributes$spellcheck = $elm$html$Html$Attributes$boolProperty('spellcheck');
var $author$project$Icon$trash = _List_fromArray(
	[
		$author$project$Icon$P('M3 6h18'),
		$author$project$Icon$P('M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6'),
		$author$project$Icon$P('M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2')
	]);
var $elm$html$Html$Attributes$value = $elm$html$Html$Attributes$stringProperty('value');
var $author$project$Pages$App$dangerZone = function (model) {
	return A2(
		$elm$html$Html$section,
		_List_fromArray(
			[
				$elm$html$Html$Attributes$class('block')
			]),
		_List_fromArray(
			[
				A2(
				$elm$html$Html$div,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('block-head')
					]),
				_List_fromArray(
					[
						A2(
						$elm$html$Html$h2,
						_List_Nil,
						_List_fromArray(
							[
								$elm$html$Html$text('Delete app')
							]))
					])),
				A2(
				$elm$html$Html$div,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('card danger')
					]),
				_List_fromArray(
					[
						A2(
						$elm$html$Html$p,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('lede muted')
							]),
						_List_fromArray(
							[
								$elm$html$Html$text('Removes the app record, its container and its route. Volumes and S3 backups are left alone. Stop the app first: the server refuses to delete a running one.')
							])),
						A2(
						$elm$html$Html$form,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('inline-form'),
								$elm$html$Html$Events$onSubmit($author$project$Pages$App$DeleteApp)
							]),
						_List_fromArray(
							[
								A2(
								$elm$html$Html$input,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$type_('text'),
										$elm$html$Html$Attributes$placeholder('type “' + (model.cm + '” to confirm')),
										$elm$html$Html$Attributes$autocomplete(false),
										$elm$html$Html$Attributes$spellcheck(false),
										A2($elm$html$Html$Attributes$attribute, 'autocapitalize', 'none'),
										$elm$html$Html$Attributes$value(model.a_),
										$elm$html$Html$Events$onInput($author$project$Pages$App$Typed)
									]),
								_List_Nil),
								A2(
								$elm$html$Html$button,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('btn btn-danger'),
										$elm$html$Html$Attributes$classList(
										_List_fromArray(
											[
												_Utils_Tuple2('busy', model.aj)
											])),
										$elm$html$Html$Attributes$type_('submit'),
										$elm$html$Html$Attributes$disabled(
										(!_Utils_eq(model.a_, model.cm)) || model.aj)
									]),
								_List_fromArray(
									[
										A2($author$project$Icon$viewSized, 16, $author$project$Icon$trash),
										$elm$html$Html$text('Delete app')
									]))
							]))
					]))
			]));
};
var $author$project$Icon$chevronRight = _List_fromArray(
	[
		$author$project$Icon$P('m9 18 6-6-6-6')
	]);
var $author$project$Route$appTabHref = F2(
	function (name, tab) {
		var slug = A2(
			$elm$core$Maybe$withDefault,
			'overview',
			A2(
				$elm$core$Maybe$map,
				function (_v1) {
					var s = _v1.b;
					return s;
				},
				$elm$core$List$head(
					A2(
						$elm$core$List$filter,
						function (_v0) {
							var t = _v0.a;
							return _Utils_eq(t, tab);
						},
						$author$project$Route$tabs))));
		return '/apps/' + ($elm$url$Url$percentEncode(name) + ((!tab) ? '' : ('?tab=' + slug)));
	});
var $author$project$Pages$App$deployHref = F2(
	function (name, d) {
		return A2($author$project$Route$appTabHref, name, 0) + ('/deploys/' + d.S);
	});
var $author$project$Format$shortSha = $elm$core$String$left(7);
var $author$project$Ui$statusTone = function (state) {
	switch (state) {
		case 'running':
			return 'good';
		case 'succeeded':
			return 'good';
		case 'failed':
			return 'bad';
		case 'crashed':
			return 'bad';
		case 'in_progress':
			return 'busy';
		case 'starting':
			return 'busy';
		case 'stopping':
			return 'busy';
		case 'building':
			return 'busy';
		case 'pending':
			return 'busy';
		default:
			return 'idle';
	}
};
var $author$project$Ui$statusDot = function (state) {
	return A2(
		$elm$html$Html$span,
		_List_fromArray(
			[
				$elm$html$Html$Attributes$class(
				'dot ' + $author$project$Ui$statusTone(state)),
				A2($elm$html$Html$Attributes$attribute, 'aria-hidden', 'true')
			]),
		_List_Nil);
};
var $elm$core$String$replace = F3(
	function (before, after, string) {
		return A2(
			$elm$core$String$join,
			after,
			A2($elm$core$String$split, before, string));
	});
var $author$project$Ui$statusLabel = function (state) {
	if (state === 'in_progress') {
		return 'deploying';
	} else {
		return A3($elm$core$String$replace, '_', ' ', state);
	}
};
var $author$project$Ui$statusChip = function (state) {
	return A2(
		$elm$html$Html$span,
		_List_fromArray(
			[
				$elm$html$Html$Attributes$class(
				'chip ' + $author$project$Ui$statusTone(state))
			]),
		_List_fromArray(
			[
				$author$project$Ui$statusDot(state),
				$elm$html$Html$text(
				$author$project$Ui$statusLabel(state))
			]));
};
var $author$project$Pages$App$deployRow = F5(
	function (ctx, app, live, i, d) {
		return A2(
			$elm$html$Html$li,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('row'),
					$author$project$Ui$stagger(i)
				]),
			_List_fromArray(
				[
					A2(
					$elm$html$Html$a,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('row-main'),
							$elm$html$Html$Attributes$href(
							A2($author$project$Pages$App$deployHref, app.cm, d))
						]),
					_List_fromArray(
						[
							A2(
							$elm$html$Html$div,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('grow')
								]),
							_List_fromArray(
								[
									A2(
									$elm$html$Html$div,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('row-title')
										]),
									_List_fromArray(
										[
											$author$project$Ui$statusChip(d.bB),
											A2(
											$author$project$Ui$viewIf,
											live,
											A2($author$project$Ui$chip, 'outline', 'live')),
											A2(
											$elm$html$Html$span,
											_List_fromArray(
												[
													$elm$html$Html$Attributes$class('row-meta')
												]),
											_List_fromArray(
												[
													function () {
													var _v0 = d.dE;
													if (!_v0.$) {
														var sha = _v0.a;
														return A2(
															$elm$html$Html$span,
															_List_fromArray(
																[
																	$elm$html$Html$Attributes$class('mono')
																]),
															_List_fromArray(
																[
																	$elm$html$Html$text(
																	$author$project$Format$shortSha(sha) + ' · ')
																]));
													} else {
														return $author$project$Ui$none;
													}
												}(),
													A2($author$project$Ui$time, ctx, d.bH)
												]))
										])),
									A2(
									$elm$html$Html$div,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('row-sub mono ellipsis')
										]),
									_List_fromArray(
										[
											$elm$html$Html$text(d.cg)
										])),
									function () {
									var _v1 = d.b8;
									if (!_v1.$) {
										var err = _v1.a;
										return A2(
											$elm$html$Html$p,
											_List_fromArray(
												[
													$elm$html$Html$Attributes$class('row-error')
												]),
											_List_fromArray(
												[
													$elm$html$Html$text(err)
												]));
									} else {
										return $author$project$Ui$none;
									}
								}()
								])),
							A2(
							$elm$html$Html$span,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('chev')
								]),
							_List_fromArray(
								[
									A2($author$project$Icon$viewSized, 16, $author$project$Icon$chevronRight)
								]))
						]))
				]));
	});
var $author$project$Pages$App$deploysSection = F3(
	function (ctx, model, app) {
		var _v0 = model.ak;
		switch (_v0.$) {
			case 0:
				return A2(
					$author$project$Ui$section,
					{y: $elm$core$Maybe$Nothing, A: true, eE: 'Deploys'},
					_List_fromArray(
						[
							$author$project$Ui$skeletonRows(4)
						]));
			case 2:
				var e = _v0.a;
				return A2(
					$author$project$Ui$section,
					{y: $elm$core$Maybe$Nothing, A: false, eE: 'Deploys'},
					_List_fromArray(
						[
							A3($author$project$Ui$errorNote, 'deploys', e, $elm$core$Maybe$Nothing)
						]));
			default:
				if (!_v0.a.b) {
					return A2(
						$author$project$Ui$section,
						{y: $elm$core$Maybe$Nothing, A: true, eE: 'Deploys'},
						_List_fromArray(
							[
								$author$project$Ui$empty('No deploys yet.')
							]));
				} else {
					var ds = _v0.a;
					var liveId = A2(
						$elm$core$Maybe$map,
						function ($) {
							return $.S;
						},
						$elm$core$List$head(
							A2(
								$elm$core$List$filter,
								function (d) {
									return d.bB === 'succeeded';
								},
								ds)));
					return A2(
						$author$project$Ui$section,
						{
							y: $elm$core$Maybe$Nothing,
							A: true,
							eE: 'Last ' + A3(
								$author$project$Format$plural,
								$elm$core$List$length(ds),
								'deploy',
								'deploys')
						},
						_List_fromArray(
							[
								A2(
								$elm$html$Html$ul,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('rows')
									]),
								A2(
									$elm$core$List$indexedMap,
									F2(
										function (i, d) {
											return A5(
												$author$project$Pages$App$deployRow,
												ctx,
												app,
												_Utils_eq(
													$elm$core$Maybe$Just(d.S),
													liveId),
												i,
												d);
										}),
									ds))
							]));
				}
		}
	});
var $author$project$Pages$App$AddDomain = {$: 29};
var $author$project$Pages$App$NewDomain = function (a) {
	return {$: 28, a: a};
};
var $author$project$Pages$App$RemoveDomain = function (a) {
	return {$: 31, a: a};
};
var $author$project$Icon$external = _List_fromArray(
	[
		$author$project$Icon$P('M15 3h6v6'),
		$author$project$Icon$P('M10 14 21 3'),
		$author$project$Icon$P('M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6')
	]);
var $elm$html$Html$Attributes$rel = _VirtualDom_attribute('rel');
var $elm$html$Html$Attributes$target = $elm$html$Html$Attributes$stringProperty('target');
var $author$project$Icon$x = _List_fromArray(
	[
		$author$project$Icon$P('M18 6 6 18'),
		$author$project$Icon$P('m6 6 12 12')
	]);
var $author$project$Pages$App$domainsSection = function (model) {
	return A2(
		$author$project$Ui$section,
		{y: $elm$core$Maybe$Nothing, A: true, eE: 'Custom domains'},
		_List_fromArray(
			[
				function () {
				var _v0 = model.a9;
				_v0$2:
				while (true) {
					switch (_v0.$) {
						case 1:
							if (_v0.a.b) {
								var ds = _v0.a;
								return A2(
									$elm$html$Html$ul,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('rows')
										]),
									A2(
										$elm$core$List$indexedMap,
										F2(
											function (i, d) {
												return A2(
													$elm$html$Html$li,
													_List_fromArray(
														[
															$elm$html$Html$Attributes$class('row'),
															$author$project$Ui$stagger(i)
														]),
													_List_fromArray(
														[
															A2(
															$elm$html$Html$a,
															_List_fromArray(
																[
																	$elm$html$Html$Attributes$class('grow break link-ext'),
																	$elm$html$Html$Attributes$href('https://' + d),
																	$elm$html$Html$Attributes$target('_blank'),
																	$elm$html$Html$Attributes$rel('noopener noreferrer')
																]),
															_List_fromArray(
																[
																	$elm$html$Html$text(d),
																	$elm$html$Html$text(' '),
																	A2($author$project$Icon$viewSized, 12, $author$project$Icon$external)
																])),
															$author$project$Ui$confirm(
															{
																bl: $elm$core$Maybe$Just('Remove ' + d),
																bm: $author$project$Pages$App$Arm,
																g: model.g,
																bo: 'Remove',
																v: false,
																bM: 'domain:' + d,
																br: 'icon',
																aq: _List_fromArray(
																	[
																		$author$project$Icon$view($author$project$Icon$x)
																	]),
																bt: $author$project$Pages$App$RemoveDomain(d)
															})
														]));
											}),
										ds));
							} else {
								break _v0$2;
							}
						case 2:
							var e = _v0.a;
							return A2(
								$elm$html$Html$div,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('pad')
									]),
								_List_fromArray(
									[
										A3($author$project$Ui$errorNote, 'domains', e, $elm$core$Maybe$Nothing)
									]));
						default:
							break _v0$2;
					}
				}
				return $author$project$Ui$none;
			}(),
				A2(
				$elm$html$Html$form,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('inline-form pad'),
						$elm$html$Html$Events$onSubmit($author$project$Pages$App$AddDomain)
					]),
				_List_fromArray(
					[
						A2(
						$elm$html$Html$input,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$type_('text'),
								A2($elm$html$Html$Attributes$attribute, 'inputmode', 'url'),
								$elm$html$Html$Attributes$placeholder('app.example.com'),
								$elm$html$Html$Attributes$autocomplete(false),
								$elm$html$Html$Attributes$spellcheck(false),
								A2($elm$html$Html$Attributes$attribute, 'autocapitalize', 'none'),
								$elm$html$Html$Attributes$value(model.at),
								$elm$html$Html$Events$onInput($author$project$Pages$App$NewDomain)
							]),
						_List_Nil),
						A2(
						$elm$html$Html$button,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('btn btn-outline'),
								$elm$html$Html$Attributes$classList(
								_List_fromArray(
									[
										_Utils_Tuple2('busy', model.aA)
									])),
								$elm$html$Html$Attributes$type_('submit'),
								$elm$html$Html$Attributes$disabled(
								model.aA || ($elm$core$String$trim(model.at) === ''))
							]),
						_List_fromArray(
							[
								$elm$html$Html$text('Add domain')
							])),
						$author$project$Ui$hint(
						_List_fromArray(
							[
								$elm$html$Html$text('Point the domain\'s DNS at this server first. Caddy issues the certificate on the first request.')
							]))
					]))
			]));
};
var $author$project$Pages$App$DeleteEnv = function (a) {
	return {$: 26, a: a};
};
var $author$project$Pages$App$NewKey = function (a) {
	return {$: 22, a: a};
};
var $author$project$Pages$App$NewValue = function (a) {
	return {$: 23, a: a};
};
var $author$project$Pages$App$SaveEnv = {$: 24};
var $author$project$Pages$App$StartAdding = function (a) {
	return {$: 21, a: a};
};
var $author$project$Pages$App$ToggleReveal = function (a) {
	return {$: 20, a: a};
};
var $elm$html$Html$Attributes$autofocus = $elm$html$Html$Attributes$boolProperty('autofocus');
var $author$project$Icon$eye = _List_fromArray(
	[
		$author$project$Icon$P('M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z'),
		A3($author$project$Icon$C, 12, 12, 3)
	]);
var $author$project$Icon$eyeOff = _List_fromArray(
	[
		$author$project$Icon$P('M9.88 9.88a3 3 0 1 0 4.24 4.24'),
		$author$project$Icon$P('M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68'),
		$author$project$Icon$P('M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61'),
		$author$project$Icon$P('m2 2 20 20')
	]);
var $author$project$Icon$plus = _List_fromArray(
	[
		$author$project$Icon$P('M5 12h14'),
		$author$project$Icon$P('M12 5v14')
	]);
var $author$project$Pages$App$envSection = function (model) {
	return A2(
		$author$project$Ui$section,
		{
			y: model.ae ? $elm$core$Maybe$Nothing : $elm$core$Maybe$Just(
				A3(
					$author$project$Ui$btn,
					'ghost sm',
					{
						m: false,
						v: false,
						_: $author$project$Pages$App$StartAdding(true)
					},
					_List_fromArray(
						[
							A2($author$project$Icon$viewSized, 15, $author$project$Icon$plus),
							$elm$html$Html$text('Add')
						]))),
			A: true,
			eE: 'Environment'
		},
		_List_fromArray(
			[
				function () {
				var _v0 = model.aJ;
				switch (_v0.$) {
					case 0:
						return $author$project$Ui$skeletonRows(2);
					case 2:
						var e = _v0.a;
						return A2(
							$elm$html$Html$div,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('pad')
								]),
							_List_fromArray(
								[
									A3($author$project$Ui$errorNote, 'environment', e, $elm$core$Maybe$Nothing)
								]));
					default:
						if (!_v0.a.b) {
							return A2(
								$author$project$Ui$viewIf,
								!model.ae,
								$author$project$Ui$empty('No environment variables set.'));
						} else {
							var vars = _v0.a;
							return A2(
								$elm$html$Html$ul,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('rows')
									]),
								A2(
									$elm$core$List$indexedMap,
									F2(
										function (i, e) {
											var shown = A2($elm$core$Set$member, e.bM, model.az);
											return A2(
												$elm$html$Html$li,
												_List_fromArray(
													[
														$elm$html$Html$Attributes$class('row env-row'),
														$author$project$Ui$stagger(i)
													]),
												_List_fromArray(
													[
														A2(
														$elm$html$Html$div,
														_List_fromArray(
															[
																$elm$html$Html$Attributes$class('grow')
															]),
														_List_fromArray(
															[
																A2(
																$elm$html$Html$div,
																_List_fromArray(
																	[
																		$elm$html$Html$Attributes$class('mono env-key break')
																	]),
																_List_fromArray(
																	[
																		$elm$html$Html$text(e.bM)
																	])),
																shown ? A2(
																$elm$html$Html$div,
																_List_fromArray(
																	[
																		$elm$html$Html$Attributes$class('mono env-value break reveal')
																	]),
																_List_fromArray(
																	[
																		(e.eO === '') ? A2(
																		$elm$html$Html$span,
																		_List_fromArray(
																			[
																				$elm$html$Html$Attributes$class('muted')
																			]),
																		_List_fromArray(
																			[
																				$elm$html$Html$text('(empty)')
																			])) : $elm$html$Html$text(e.eO)
																	])) : A2(
																$elm$html$Html$div,
																_List_fromArray(
																	[
																		$elm$html$Html$Attributes$class('mono env-mask'),
																		A2($elm$html$Html$Attributes$attribute, 'aria-label', 'hidden value')
																	]),
																_List_fromArray(
																	[
																		$elm$html$Html$text('••••••••')
																	]))
															])),
														A2(
														$elm$html$Html$button,
														_List_fromArray(
															[
																$elm$html$Html$Attributes$class('icon-btn'),
																$elm$html$Html$Attributes$type_('button'),
																$elm$html$Html$Events$onClick(
																$author$project$Pages$App$ToggleReveal(e.bM)),
																A2(
																$elm$html$Html$Attributes$attribute,
																'aria-pressed',
																shown ? 'true' : 'false'),
																A2(
																$elm$html$Html$Attributes$attribute,
																'aria-label',
																_Utils_ap(
																	shown ? 'Hide ' : 'Show ',
																	e.bM))
															]),
														_List_fromArray(
															[
																$author$project$Icon$view(
																shown ? $author$project$Icon$eyeOff : $author$project$Icon$eye)
															])),
														$author$project$Ui$confirm(
														{
															bl: $elm$core$Maybe$Just('Delete ' + e.bM),
															bm: $author$project$Pages$App$Arm,
															g: model.g,
															bo: 'Delete',
															v: false,
															bM: 'env:' + e.bM,
															br: 'icon',
															aq: _List_fromArray(
																[
																	$author$project$Icon$view($author$project$Icon$trash)
																]),
															bt: $author$project$Pages$App$DeleteEnv(e.bM)
														})
													]));
										}),
									vars));
						}
				}
			}(),
				A2(
				$author$project$Ui$viewIf,
				model.ae,
				A2(
					$elm$html$Html$form,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('inline-form pad'),
							$elm$html$Html$Attributes$classList(
							_List_fromArray(
								[
									_Utils_Tuple2(
									'bordered-top',
									!_Utils_eq(
										$author$project$Page$toMaybe(model.aJ),
										$elm$core$Maybe$Just(_List_Nil)))
								])),
							$elm$html$Html$Events$onSubmit($author$project$Pages$App$SaveEnv)
						]),
					_List_fromArray(
						[
							A2(
							$elm$html$Html$input,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('mono'),
									$elm$html$Html$Attributes$type_('text'),
									$elm$html$Html$Attributes$placeholder('KEY'),
									$elm$html$Html$Attributes$autocomplete(false),
									$elm$html$Html$Attributes$spellcheck(false),
									A2($elm$html$Html$Attributes$attribute, 'autocapitalize', 'characters'),
									A2($elm$html$Html$Attributes$attribute, 'required', ''),
									$elm$html$Html$Attributes$value(model.W),
									$elm$html$Html$Events$onInput($author$project$Pages$App$NewKey),
									$elm$html$Html$Attributes$autofocus(true)
								]),
							_List_Nil),
							A2(
							$elm$html$Html$input,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$type_('password'),
									$elm$html$Html$Attributes$placeholder('value'),
									$elm$html$Html$Attributes$autocomplete(false),
									$elm$html$Html$Attributes$value(model.av),
									$elm$html$Html$Events$onInput($author$project$Pages$App$NewValue)
								]),
							_List_Nil),
							A2(
							$elm$html$Html$div,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('button-row')
								]),
							_List_fromArray(
								[
									A2(
									$elm$html$Html$button,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('btn btn-primary'),
											$elm$html$Html$Attributes$classList(
											_List_fromArray(
												[
													_Utils_Tuple2('busy', model.aB)
												])),
											$elm$html$Html$Attributes$type_('submit'),
											$elm$html$Html$Attributes$disabled(
											model.aB || ($elm$core$String$trim(model.W) === ''))
										]),
									_List_fromArray(
										[
											$elm$html$Html$text('Save')
										])),
									A3(
									$author$project$Ui$btn,
									'ghost',
									{
										m: false,
										v: false,
										_: $author$project$Pages$App$StartAdding(false)
									},
									_List_fromArray(
										[
											$elm$html$Html$text('Cancel')
										]))
								])),
							$author$project$Ui$hint(
							_List_fromArray(
								[
									$elm$html$Html$text('Saving an existing key replaces its value. Changes apply on the next start, restart or redeploy.')
								]))
						])))
			]));
};
var $author$project$Pages$App$ClearPath = {$: 36};
var $author$project$Pages$App$DraftPath = function (a) {
	return {$: 33, a: a};
};
var $author$project$Pages$App$SavePath = {$: 34};
var $author$project$Pages$App$healthCheckSection = function (model) {
	var current = A2(
		$elm$core$Maybe$andThen,
		$elm$core$Basics$identity,
		$author$project$Page$toMaybe(model.aN));
	return A2(
		$author$project$Ui$section,
		{
			y: A2(
				$elm$core$Maybe$map,
				function (_v0) {
					return $author$project$Ui$confirm(
						{
							bl: $elm$core$Maybe$Nothing,
							bm: $author$project$Pages$App$Arm,
							g: model.g,
							bo: 'Clear it?',
							v: false,
							bM: 'clear-path',
							br: 'ghost sm',
							aq: _List_fromArray(
								[
									$elm$html$Html$text('Clear')
								]),
							bt: $author$project$Pages$App$ClearPath
						});
				},
				current),
			A: false,
			eE: 'Health check'
		},
		_List_fromArray(
			[
				function () {
				var _v1 = _Utils_Tuple2(model.aN, current);
				if (_v1.a.$ === 2) {
					var e = _v1.a.a;
					return A3($author$project$Ui$errorNote, 'health check', e, $elm$core$Maybe$Nothing);
				} else {
					if (!_v1.b.$) {
						var path = _v1.b.a;
						return A2(
							$elm$html$Html$p,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('lede')
								]),
							_List_fromArray(
								[
									$elm$html$Html$text('Deploys wait for '),
									A2(
									$elm$html$Html$code,
									_List_Nil,
									_List_fromArray(
										[
											$elm$html$Html$text(path)
										])),
									$elm$html$Html$text(' to answer before traffic moves over.')
								]));
					} else {
						return A2(
							$elm$html$Html$p,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('lede muted')
								]),
							_List_fromArray(
								[
									$elm$html$Html$text('None. New containers get traffic without being probed first.')
								]));
					}
				}
			}(),
				A2(
				$elm$html$Html$form,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('inline-form'),
						$elm$html$Html$Events$onSubmit($author$project$Pages$App$SavePath)
					]),
				_List_fromArray(
					[
						A2(
						$elm$html$Html$input,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('mono'),
								$elm$html$Html$Attributes$type_('text'),
								$elm$html$Html$Attributes$placeholder('/healthz'),
								$elm$html$Html$Attributes$autocomplete(false),
								$elm$html$Html$Attributes$spellcheck(false),
								A2($elm$html$Html$Attributes$attribute, 'autocapitalize', 'none'),
								$elm$html$Html$Attributes$value(model.al),
								$elm$html$Html$Events$onInput($author$project$Pages$App$DraftPath)
							]),
						_List_Nil),
						A2(
						$elm$html$Html$button,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('btn btn-outline'),
								$elm$html$Html$Attributes$classList(
								_List_fromArray(
									[
										_Utils_Tuple2('busy', model.aC)
									])),
								$elm$html$Html$Attributes$type_('submit'),
								$elm$html$Html$Attributes$disabled(
								model.aC || ($elm$core$String$trim(model.al) === ''))
							]),
						_List_fromArray(
							[
								$elm$html$Html$text(
								_Utils_eq(current, $elm$core$Maybe$Nothing) ? 'Set path' : 'Replace')
							]))
					]))
			]));
};
var $author$project$Format$host = function (url) {
	return A2($elm$core$String$startsWith, 'https://', url) ? A2($elm$core$String$dropLeft, 8, url) : (A2($elm$core$String$startsWith, 'http://', url) ? A2($elm$core$String$dropLeft, 7, url) : url);
};
var $author$project$Pages$App$Hover = function (a) {
	return {$: 9, a: a};
};
var $elm$html$Html$dd = _VirtualDom_node('dd');
var $elm$html$Html$dt = _VirtualDom_node('dt');
var $author$project$Ui$fact = F2(
	function (label, value) {
		return A2(
			$elm$html$Html$div,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('fact')
				]),
			_List_fromArray(
				[
					A2(
					$elm$html$Html$dt,
					_List_Nil,
					_List_fromArray(
						[
							$elm$html$Html$text(label)
						])),
					A2($elm$html$Html$dd, _List_Nil, value)
				]));
	});
var $elm$html$Html$dl = _VirtualDom_node('dl');
var $author$project$Ui$facts = $elm$html$Html$dl(
	_List_fromArray(
		[
			$elm$html$Html$Attributes$class('facts')
		]));
var $author$project$Metrics$bucketMinutes = 15;
var $elm$core$List$maximum = function (list) {
	if (list.b) {
		var x = list.a;
		var xs = list.b;
		return $elm$core$Maybe$Just(
			A3($elm$core$List$foldl, $elm$core$Basics$max, x, xs));
	} else {
		return $elm$core$Maybe$Nothing;
	}
};
var $elm$core$List$sum = function (numbers) {
	return A3($elm$core$List$foldl, $elm$core$Basics$add, 0, numbers);
};
var $author$project$Metrics$mean = function (xs) {
	return $elm$core$List$isEmpty(xs) ? $elm$core$Maybe$Nothing : $elm$core$Maybe$Just(
		$elm$core$List$sum(xs) / $elm$core$List$length(xs));
};
var $author$project$Metrics$bucketCpu = function (samples) {
	var size = $author$project$Metrics$bucketMinutes * 60000;
	var add = F2(
		function (s, acc) {
			var _v1 = $author$project$Format$parseTime(s.eH);
			if (_v1.$ === 1) {
				return acc;
			} else {
				var t = _v1.a;
				var key = ((t / size) | 0) * size;
				var vals = A2(
					$elm$core$Maybe$withDefault,
					_List_Nil,
					A2($elm$core$Dict$get, key, acc));
				return A3(
					$elm$core$Dict$insert,
					key,
					function () {
						var _v2 = s.dh;
						if (!_v2.$) {
							var c = _v2.a;
							return A2($elm$core$List$cons, c, vals);
						} else {
							return vals;
						}
					}(),
					acc);
			}
		});
	return A2(
		$elm$core$List$map,
		function (_v0) {
			var key = _v0.a;
			var vals = _v0.b;
			return {
				bR: $elm$core$List$maximum(vals),
				eA: key,
				eO: $author$project$Metrics$mean(vals)
			};
		},
		$elm$core$Dict$toList(
			A3($elm$core$List$foldl, add, $elm$core$Dict$empty, samples)));
};
var $author$project$Metrics$latest = F2(
	function (pick, samples) {
		return A3(
			$elm$core$List$foldl,
			F2(
				function (s, acc) {
					var _v0 = pick(s);
					if (!_v0.$) {
						var v = _v0.a;
						return $elm$core$Maybe$Just(v);
					} else {
						return acc;
					}
				}),
			$elm$core$Maybe$Nothing,
			samples);
	});
var $author$project$Metrics$peakCpu = function (samples) {
	return $elm$core$List$maximum(
		A2(
			$elm$core$List$filterMap,
			function ($) {
				return $.dh;
			},
			samples));
};
var $author$project$Metrics$recentCpu = F2(
	function (nowMillis, samples) {
		return $author$project$Metrics$mean(
			A2(
				$elm$core$List$filterMap,
				function ($) {
					return $.dh;
				},
				A2(
					$elm$core$List$filter,
					function (s) {
						return _Utils_cmp(
							A2(
								$elm$core$Maybe$withDefault,
								0,
								$author$project$Format$parseTime(s.eH)),
							nowMillis - ($author$project$Metrics$bucketMinutes * 60000)) > -1;
					},
					samples)));
	});
var $author$project$Metrics$series = F2(
	function (pick, samples) {
		return A2(
			$elm$core$List$filterMap,
			function (s) {
				return A2(
					$elm$core$Maybe$map,
					function (t) {
						return {
							bR: $elm$core$Maybe$Nothing,
							eA: t,
							eO: pick(s)
						};
					},
					$author$project$Format$parseTime(s.eH));
			},
			samples);
	});
var $author$project$Chart$n = function (v) {
	return $elm$core$String$fromFloat(
		$elm$core$Basics$round(v * 10) / 10);
};
var $author$project$Chart$curve = function (pts) {
	if (!pts.b) {
		return '';
	} else {
		var _v1 = pts.a;
		var x0 = _v1.a;
		var y0 = _v1.b;
		var rest = pts.b;
		var step = F2(
			function (_v2, _v3) {
				var x = _v2.a;
				var y = _v2.b;
				var acc = _v3.a;
				var _v4 = _v3.b;
				var px = _v4.a;
				var py = _v4.b;
				var mx = (px + x) / 2;
				return _Utils_Tuple2(
					acc + (' C' + ($author$project$Chart$n(mx) + (',' + ($author$project$Chart$n(py) + (' ' + ($author$project$Chart$n(mx) + (',' + ($author$project$Chart$n(y) + (' ' + ($author$project$Chart$n(x) + (',' + $author$project$Chart$n(y)))))))))))),
					_Utils_Tuple2(x, y));
			});
		return A3(
			$elm$core$List$foldl,
			step,
			_Utils_Tuple2(
				'M' + ($author$project$Chart$n(x0) + (',' + $author$project$Chart$n(y0))),
				_Utils_Tuple2(x0, y0)),
			rest).a;
	}
};
var $author$project$Chart$height = 56;
var $author$project$Chart$area = function (pts) {
	var _v0 = _Utils_Tuple2(
		$elm$core$List$head(pts),
		$elm$core$List$head(
			$elm$core$List$reverse(pts)));
	if ((!_v0.a.$) && (!_v0.b.$)) {
		var _v1 = _v0.a.a;
		var fx = _v1.a;
		var _v2 = _v0.b.a;
		var lx = _v2.a;
		return $author$project$Chart$curve(pts) + (' L' + ($author$project$Chart$n(lx) + (',' + ($author$project$Chart$n($author$project$Chart$height) + (' L' + ($author$project$Chart$n(fx) + (',' + ($author$project$Chart$n($author$project$Chart$height) + ' Z'))))))));
	} else {
		return '';
	}
};
var $elm$core$Basics$clamp = F3(
	function (low, high, number) {
		return (_Utils_cmp(number, low) < 0) ? low : ((_Utils_cmp(number, high) > 0) ? high : number);
	});
var $elm$svg$Svg$defs = $elm$svg$Svg$trustedNode('defs');
var $elm$core$List$drop = F2(
	function (n, list) {
		drop:
		while (true) {
			if (n <= 0) {
				return list;
			} else {
				if (!list.b) {
					return list;
				} else {
					var x = list.a;
					var xs = list.b;
					var $temp$n = n - 1,
						$temp$list = xs;
					n = $temp$n;
					list = $temp$list;
					continue drop;
				}
			}
		}
	});
var $elm$svg$Svg$g = $elm$svg$Svg$trustedNode('g');
var $elm$svg$Svg$Attributes$id = _VirtualDom_attribute('id');
var $author$project$Chart$isoOf = function (millis) {
	var p2 = function (v) {
		return A3(
			$elm$core$String$padLeft,
			2,
			'0',
			$elm$core$String$fromInt(v));
	};
	var days = $elm$core$Basics$floor(millis / 86400000);
	var secs = ((millis - (days * 86400000)) / 1000) | 0;
	var _v0 = $author$project$Format$civilFromDays(days);
	var y = _v0.a;
	var m = _v0.b;
	var d = _v0.c;
	return $elm$core$String$fromInt(y) + ('-' + (p2(m) + ('-' + (p2(d) + ('T' + (p2((secs / 3600) | 0) + (':' + (p2(
		A2($elm$core$Basics$modBy, 60, (secs / 60) | 0)) + (':' + (p2(
		A2($elm$core$Basics$modBy, 60, secs)) + 'Z'))))))))));
};
var $elm$svg$Svg$line = $elm$svg$Svg$trustedNode('line');
var $elm$svg$Svg$linearGradient = $elm$svg$Svg$trustedNode('linearGradient');
var $elm$svg$Svg$Attributes$offset = _VirtualDom_attribute('offset');
var $elm$svg$Svg$Attributes$preserveAspectRatio = _VirtualDom_attribute('preserveAspectRatio');
var $elm$svg$Svg$stop = $elm$svg$Svg$trustedNode('stop');
var $author$project$Chart$width = 300;
var $elm$svg$Svg$Attributes$x1 = _VirtualDom_attribute('x1');
var $elm$svg$Svg$Attributes$x2 = _VirtualDom_attribute('x2');
var $elm$svg$Svg$Attributes$y1 = _VirtualDom_attribute('y1');
var $elm$svg$Svg$Attributes$y2 = _VirtualDom_attribute('y2');
var $author$project$Chart$sparkline = function (o) {
	var indexed = A2($elm$core$List$indexedMap, $elm$core$Tuple$pair, o.bw);
	var peaks = A2(
		$elm$core$List$filterMap,
		function (_v9) {
			var p = _v9.b;
			return p.bR;
		},
		indexed);
	var values = A2(
		$elm$core$List$filterMap,
		function (_v8) {
			var p = _v8.b;
			return p.eO;
		},
		indexed);
	var count = $elm$core$List$length(o.bw);
	if ($elm$core$List$isEmpty(values)) {
		return A2(
			$elm$html$Html$div,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('spark empty-spark')
				]),
			_List_fromArray(
				[
					$elm$html$Html$text('no data yet')
				]));
	} else {
		var xAt = function (i) {
			return (count <= 1) ? ($author$project$Chart$width / 2) : ((i / (count - 1)) * $author$project$Chart$width);
		};
		var hovered = A2(
			$elm$core$Maybe$andThen,
			function (i) {
				return A2(
					$elm$core$Maybe$map,
					$elm$core$Tuple$pair(i),
					$elm$core$List$head(
						A2($elm$core$List$drop, i, o.bw)));
			},
			o.cf);
		var hit = A3(
			$elm$json$Json$Decode$map2,
			F2(
				function (x, w) {
					return ((w <= 0) || (!count)) ? o.bu($elm$core$Maybe$Nothing) : o.bu(
						$elm$core$Maybe$Just(
							A3(
								$elm$core$Basics$clamp,
								0,
								count - 1,
								$elm$core$Basics$round((x / w) * (count - 1)))));
				}),
			A2($elm$json$Json$Decode$field, 'offsetX', $elm$json$Json$Decode$float),
			A2(
				$elm$json$Json$Decode$at,
				_List_fromArray(
					['target', 'clientWidth']),
				$elm$json$Json$Decode$float));
		var dataMax = A2(
			$elm$core$Maybe$withDefault,
			0,
			$elm$core$List$maximum(
				_Utils_ap(values, peaks)));
		var top = function () {
			var _v7 = o.ck;
			if (!_v7.$) {
				var m = _v7.a;
				return A2($elm$core$Basics$max, m, dataMax);
			} else {
				return A2($elm$core$Basics$max, dataMax * 1.15, 0.000001);
			}
		}();
		var yAt = function (v) {
			return ($author$project$Chart$height - 2) - ((v / top) * ($author$project$Chart$height - 6));
		};
		var coords = function (pick) {
			return A2(
				$elm$core$List$filterMap,
				function (_v6) {
					var i = _v6.a;
					var p = _v6.b;
					return A2(
						$elm$core$Maybe$map,
						function (v) {
							return _Utils_Tuple2(
								xAt(i),
								yAt(v));
						},
						pick(p));
				},
				indexed);
		};
		var line = coords(
			function ($) {
				return $.eO;
			});
		var peakLine = coords(
			function ($) {
				return $.bR;
			});
		return A2(
			$elm$html$Html$div,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('spark ' + o.cP)
				]),
			_List_fromArray(
				[
					A2(
					$elm$svg$Svg$svg,
					_List_fromArray(
						[
							$elm$svg$Svg$Attributes$viewBox(
							'0 0 ' + ($elm$core$String$fromFloat($author$project$Chart$width) + (' ' + $elm$core$String$fromFloat($author$project$Chart$height)))),
							$elm$svg$Svg$Attributes$preserveAspectRatio('none'),
							$elm$svg$Svg$Attributes$class('spark-svg'),
							A2($elm$html$Html$Attributes$attribute, 'aria-hidden', 'true')
						]),
					_List_fromArray(
						[
							A2(
							$elm$svg$Svg$defs,
							_List_Nil,
							_List_fromArray(
								[
									A2(
									$elm$svg$Svg$linearGradient,
									_List_fromArray(
										[
											$elm$svg$Svg$Attributes$id('g-' + o.S),
											$elm$svg$Svg$Attributes$x1('0'),
											$elm$svg$Svg$Attributes$y1('0'),
											$elm$svg$Svg$Attributes$x2('0'),
											$elm$svg$Svg$Attributes$y2('1')
										]),
									_List_fromArray(
										[
											A2(
											$elm$svg$Svg$stop,
											_List_fromArray(
												[
													$elm$svg$Svg$Attributes$offset('0%'),
													$elm$svg$Svg$Attributes$class('stop-top')
												]),
											_List_Nil),
											A2(
											$elm$svg$Svg$stop,
											_List_fromArray(
												[
													$elm$svg$Svg$Attributes$offset('100%'),
													$elm$svg$Svg$Attributes$class('stop-bottom')
												]),
											_List_Nil)
										]))
								])),
							A2(
							$elm$svg$Svg$path,
							_List_fromArray(
								[
									$elm$svg$Svg$Attributes$d(
									$author$project$Chart$area(line)),
									$elm$svg$Svg$Attributes$fill('url(#g-' + (o.S + ')')),
									$elm$svg$Svg$Attributes$class('spark-area')
								]),
							_List_Nil),
							$elm$core$List$isEmpty(peaks) ? A2($elm$svg$Svg$g, _List_Nil, _List_Nil) : A2(
							$elm$svg$Svg$path,
							_List_fromArray(
								[
									$elm$svg$Svg$Attributes$d(
									$author$project$Chart$curve(peakLine)),
									$elm$svg$Svg$Attributes$class('spark-peak')
								]),
							_List_Nil),
							A2(
							$elm$svg$Svg$path,
							_List_fromArray(
								[
									$elm$svg$Svg$Attributes$d(
									$author$project$Chart$curve(line)),
									$elm$svg$Svg$Attributes$class('spark-line'),
									A2($elm$html$Html$Attributes$attribute, 'pathLength', '1')
								]),
							_List_Nil),
							function () {
							if (!hovered.$) {
								var _v1 = hovered.a;
								var i = _v1.a;
								return A2(
									$elm$svg$Svg$line,
									_List_fromArray(
										[
											$elm$svg$Svg$Attributes$x1(
											$elm$core$String$fromFloat(
												xAt(i))),
											$elm$svg$Svg$Attributes$x2(
											$elm$core$String$fromFloat(
												xAt(i))),
											$elm$svg$Svg$Attributes$y1('0'),
											$elm$svg$Svg$Attributes$y2(
											$elm$core$String$fromFloat($author$project$Chart$height)),
											$elm$svg$Svg$Attributes$class('spark-cursor')
										]),
									_List_Nil);
							} else {
								return A2($elm$svg$Svg$g, _List_Nil, _List_Nil);
							}
						}()
						])),
					function () {
					if (!hovered.$) {
						var _v3 = hovered.a;
						var i = _v3.a;
						var p = _v3.b;
						var pct = (xAt(i) / $author$project$Chart$width) * 100;
						var shift = (pct > 70) ? '-100%' : ((pct < 30) ? '0' : '-50%');
						var label = function () {
							var _v4 = _Utils_Tuple2(p.eO, p.bR);
							if (!_v4.a.$) {
								if (!_v4.b.$) {
									var v = _v4.a.a;
									var pk = _v4.b.a;
									return 'avg ' + (o.bq(v) + (' · peak ' + o.bq(pk)));
								} else {
									var v = _v4.a.a;
									var _v5 = _v4.b;
									return o.bq(v);
								}
							} else {
								return 'no sample';
							}
						}();
						return A2(
							$elm$html$Html$div,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('spark-tip'),
									$author$project$Ui$vars(
									_List_fromArray(
										[
											_Utils_Tuple2(
											'left',
											$elm$core$String$fromFloat(pct) + '%'),
											_Utils_Tuple2('transform', 'translateX(' + (shift + ')'))
										]))
								]),
							_List_fromArray(
								[
									A2(
									$elm$html$Html$div,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('strong')
										]),
									_List_fromArray(
										[
											$elm$html$Html$text(label)
										])),
									A2(
									$elm$html$Html$div,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('muted')
										]),
									_List_fromArray(
										[
											$elm$html$Html$text(
											A2(
												$author$project$Format$absolute,
												o.cX,
												$author$project$Chart$isoOf(p.eA)))
										]))
								]));
					} else {
						return $author$project$Ui$none;
					}
				}(),
					A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('spark-hit'),
							A2($elm$html$Html$Events$on, 'pointermove', hit),
							A2($elm$html$Html$Events$on, 'pointerdown', hit),
							A2(
							$elm$html$Html$Events$on,
							'pointerleave',
							$elm$json$Json$Decode$succeed(
								o.bu($elm$core$Maybe$Nothing)))
						]),
					_List_Nil)
				]));
	}
};
var $author$project$Resources$tile = F6(
	function (i, extra, label, value, sub, chart) {
		return A2(
			$elm$html$Html$div,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('stat ' + extra),
					$author$project$Ui$stagger(i)
				]),
			_List_fromArray(
				[
					A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('stat-head')
						]),
					_List_fromArray(
						[
							A2(
							$elm$html$Html$span,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('eyebrow')
								]),
							_List_fromArray(
								[
									$elm$html$Html$text(label)
								])),
							A2(
							$elm$html$Html$span,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('stat-sub')
								]),
							_List_fromArray(
								[
									$elm$html$Html$text(sub)
								]))
						])),
					A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('stat-value')
						]),
					_List_fromArray(
						[
							$elm$html$Html$text(
							A2($elm$core$Maybe$withDefault, '—', value))
						])),
					chart
				]));
	});
var $author$project$Resources$view = function (o) {
	var peak = $author$project$Metrics$peakCpu(o.eu);
	var pct = function (v) {
		return $elm$core$String$fromFloat(
			$elm$core$Basics$round(v * 10) / 10) + '%';
	};
	var mem = A2(
		$author$project$Metrics$latest,
		function ($) {
			return $.d_;
		},
		o.eu);
	var disk = A2(
		$author$project$Metrics$latest,
		function ($) {
			return $.$7;
		},
		o.eu);
	var cpu = A2(
		$author$project$Metrics$recentCpu,
		$elm$time$Time$posixToMillis(o.di.Z),
		o.eu);
	var chart = F5(
		function (key, tone, mx, fmt, points) {
			return $author$project$Chart$sparkline(
				{
					bq: fmt,
					cf: function () {
						var _v1 = o.cf;
						if (!_v1.$) {
							var _v2 = _v1.a;
							var k = _v2.a;
							var i = _v2.b;
							return _Utils_eq(k, key) ? $elm$core$Maybe$Just(i) : $elm$core$Maybe$Nothing;
						} else {
							return $elm$core$Maybe$Nothing;
						}
					}(),
					S: o.S + ('-' + key),
					ck: mx,
					bu: function (h) {
						return o.bu(
							A2(
								$elm$core$Maybe$map,
								$elm$core$Tuple$pair(key),
								h));
					},
					bw: points,
					cP: tone,
					cX: o.di.cX
				});
		});
	return A2(
		$elm$html$Html$div,
		_List_fromArray(
			[
				$elm$html$Html$Attributes$class('stats')
			]),
		_List_fromArray(
			[
				A6(
				$author$project$Resources$tile,
				0,
				'wide',
				'CPU',
				A2($elm$core$Maybe$map, pct, cpu),
				$elm$core$String$fromInt($author$project$Metrics$bucketMinutes) + ('m avg' + function () {
					if (!peak.$) {
						var p = peak.a;
						return ' · peak ' + ($elm$core$String$fromInt(
							$elm$core$Basics$round(p)) + '%');
					} else {
						return '';
					}
				}()),
				A5(
					chart,
					'cpu',
					'signal',
					$elm$core$Maybe$Just(100),
					pct,
					$author$project$Metrics$bucketCpu(o.eu))),
				A6(
				$author$project$Resources$tile,
				1,
				'',
				'Memory',
				A2($elm$core$Maybe$map, $author$project$Format$bytes, mem),
				'24h',
				A5(
					chart,
					'mem',
					'warn',
					$elm$core$Maybe$Nothing,
					$author$project$Format$bytes,
					A2(
						$author$project$Metrics$series,
						function ($) {
							return $.d_;
						},
						o.eu))),
				A6(
				$author$project$Resources$tile,
				2,
				'',
				o.dp,
				A2($elm$core$Maybe$map, $author$project$Format$bytes, disk),
				'24h',
				A5(
					chart,
					'disk',
					'good',
					$elm$core$Maybe$Nothing,
					$author$project$Format$bytes,
					A2(
						$author$project$Metrics$series,
						function ($) {
							return $.$7;
						},
						o.eu)))
			]));
};
var $author$project$Pages$App$overview = F3(
	function (ctx, model, app) {
		return _List_fromArray(
			[
				A2(
				$author$project$Ui$section,
				{y: $elm$core$Maybe$Nothing, A: true, eE: 'Latest deploy'},
				_List_fromArray(
					[
						function () {
						var _v0 = model.ak;
						switch (_v0.$) {
							case 0:
								return $author$project$Ui$skeletonRows(1);
							case 2:
								var e = _v0.a;
								return A2(
									$elm$html$Html$div,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('pad')
										]),
									_List_fromArray(
										[
											A3($author$project$Ui$errorNote, 'deploys', e, $elm$core$Maybe$Nothing)
										]));
							default:
								if (!_v0.a.b) {
									return $author$project$Ui$empty('No deploys yet. Push to the repo to deploy.');
								} else {
									var _v1 = _v0.a;
									var d = _v1.a;
									return A2(
										$elm$html$Html$ul,
										_List_fromArray(
											[
												$elm$html$Html$Attributes$class('rows')
											]),
										_List_fromArray(
											[
												A5($author$project$Pages$App$deployRow, ctx, app, false, 0, d)
											]));
								}
						}
					}()
					])),
				A2(
				$author$project$Ui$section,
				{y: $elm$core$Maybe$Nothing, A: false, eE: 'Details'},
				_List_fromArray(
					[
						$author$project$Ui$facts(
						A2(
							$elm$core$List$filterMap,
							$elm$core$Basics$identity,
							_List_fromArray(
								[
									$elm$core$Maybe$Just(
									A2(
										$author$project$Ui$fact,
										'URL',
										_List_fromArray(
											[
												A2(
												$elm$html$Html$span,
												_List_fromArray(
													[
														$elm$html$Html$Attributes$class('fact-line')
													]),
												_List_fromArray(
													[
														A2(
														$elm$html$Html$a,
														_List_fromArray(
															[
																$elm$html$Html$Attributes$href(app.bZ),
																$elm$html$Html$Attributes$target('_blank'),
																$elm$html$Html$Attributes$rel('noopener noreferrer'),
																$elm$html$Html$Attributes$class('break')
															]),
														_List_fromArray(
															[
																$elm$html$Html$text(
																$author$project$Format$host(app.bZ))
															]))
													]))
											]))),
									$elm$core$List$isEmpty(app.dj) ? $elm$core$Maybe$Nothing : $elm$core$Maybe$Just(
									A2(
										$author$project$Ui$fact,
										'Domains',
										A2(
											$elm$core$List$map,
											function (d) {
												return A2(
													$elm$html$Html$a,
													_List_fromArray(
														[
															$elm$html$Html$Attributes$href('https://' + d),
															$elm$html$Html$Attributes$target('_blank'),
															$elm$html$Html$Attributes$rel('noopener noreferrer'),
															$elm$html$Html$Attributes$class('break block')
														]),
													_List_fromArray(
														[
															$elm$html$Html$text(d)
														]));
											},
											app.dj))),
									A2(
									$elm$core$Maybe$map,
									function (r) {
										return A2(
											$author$project$Ui$fact,
											'Repo',
											_List_fromArray(
												[
													A2(
													$elm$html$Html$a,
													_List_fromArray(
														[
															$elm$html$Html$Attributes$href('https://github.com/' + r),
															$elm$html$Html$Attributes$target('_blank'),
															$elm$html$Html$Attributes$rel('noopener noreferrer')
														]),
													_List_fromArray(
														[
															$elm$html$Html$text(r)
														]))
												]));
									},
									app.eo),
									A2(
									$elm$core$Maybe$map,
									function (i) {
										return A2(
											$author$project$Ui$fact,
											'Image',
											_List_fromArray(
												[
													A2(
													$elm$html$Html$code,
													_List_fromArray(
														[
															$elm$html$Html$Attributes$class('break')
														]),
													_List_fromArray(
														[
															$elm$html$Html$text(i)
														]))
												]));
									},
									app.cg),
									A2(
									$elm$core$Maybe$map,
									function (p) {
										return A2(
											$author$project$Ui$fact,
											'Port',
											_List_fromArray(
												[
													$elm$html$Html$text(
													$elm$core$String$fromInt(p))
												]));
									},
									app.eh)
								])))
					])),
				A2(
				$author$project$Ui$section,
				{y: $elm$core$Maybe$Nothing, A: true, eE: 'Resources · 24h'},
				_List_fromArray(
					[
						function () {
						var _v2 = model.aQ;
						if (_v2.$ === 2) {
							var e = _v2.a;
							return A2(
								$elm$html$Html$div,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('pad')
									]),
								_List_fromArray(
									[
										A3($author$project$Ui$errorNote, 'metrics', e, $elm$core$Maybe$Nothing)
									]));
						} else {
							return $author$project$Resources$view(
								{
									di: ctx,
									dp: 'Data',
									cf: model.cf,
									S: 'app',
									bu: $author$project$Pages$App$Hover,
									eu: A2(
										$elm$core$Maybe$withDefault,
										_List_Nil,
										$author$project$Page$toMaybe(model.aQ))
								});
						}
					}()
					]))
			]);
	});
var $author$project$Pages$App$tabBar = function (model) {
	var index = A2(
		$elm$core$Maybe$withDefault,
		0,
		A2(
			$elm$core$Maybe$map,
			$elm$core$Tuple$first,
			$elm$core$List$head(
				A2(
					$elm$core$List$filter,
					function (_v4) {
						var t = _v4.b;
						return _Utils_eq(t, model.K);
					},
					A2(
						$elm$core$List$indexedMap,
						F2(
							function (i, _v3) {
								var t = _v3.a;
								return _Utils_Tuple2(i, t);
							}),
						$author$project$Route$tabs)))));
	var deploying = function () {
		var _v1 = model.ak;
		if ((_v1.$ === 1) && _v1.a.b) {
			var _v2 = _v1.a;
			var d = _v2.a;
			return d.bB === 'in_progress';
		} else {
			return false;
		}
	}();
	return A2(
		$elm$html$Html$nav,
		_List_fromArray(
			[
				$elm$html$Html$Attributes$class('seg tabs'),
				A2($elm$html$Html$Attributes$attribute, 'role', 'tablist'),
				$author$project$Ui$vars(
				_List_fromArray(
					[
						_Utils_Tuple2(
						'--n',
						$elm$core$String$fromInt(
							$elm$core$List$length($author$project$Route$tabs))),
						_Utils_Tuple2(
						'--at',
						$elm$core$String$fromInt(index))
					]))
			]),
		A2(
			$elm$core$List$cons,
			A2(
				$elm$html$Html$span,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('seg-thumb'),
						A2($elm$html$Html$Attributes$attribute, 'aria-hidden', 'true')
					]),
				_List_Nil),
			A2(
				$elm$core$List$map,
				function (_v0) {
					var tab = _v0.a;
					var label = _v0.c;
					return A2(
						$elm$html$Html$a,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$href(
								A2($author$project$Route$appTabHref, model.cm, tab)),
								$elm$html$Html$Attributes$classList(
								_List_fromArray(
									[
										_Utils_Tuple2(
										'on',
										_Utils_eq(tab, model.K))
									])),
								A2($elm$html$Html$Attributes$attribute, 'role', 'tab'),
								A2(
								$elm$html$Html$Attributes$attribute,
								'aria-selected',
								_Utils_eq(tab, model.K) ? 'true' : 'false')
							]),
						_List_fromArray(
							[
								$elm$html$Html$text(label),
								A2(
								$author$project$Ui$viewIf,
								(tab === 1) && deploying,
								A2(
									$elm$html$Html$span,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('dot busy')
										]),
									_List_Nil))
							]));
				},
				$author$project$Route$tabs)));
};
var $author$project$Logs$CopyAll = {$: 7};
var $author$project$Logs$Download = {$: 8};
var $author$project$Logs$Latest = {$: 10};
var $author$project$Logs$Refresh = {$: 2};
var $author$project$Logs$Scrolled = function (a) {
	return {$: 9, a: a};
};
var $author$project$Logs$SetFilter = function (a) {
	return {$: 5, a: a};
};
var $author$project$Logs$SetLines = function (a) {
	return {$: 4, a: a};
};
var $author$project$Logs$TogglePause = {$: 3};
var $author$project$Logs$ToggleWrap = {$: 6};
var $author$project$Icon$arrowDown = _List_fromArray(
	[
		$author$project$Icon$P('M12 5v14'),
		$author$project$Icon$P('m19 12-7 7-7-7')
	]);
var $author$project$Icon$copy = _List_fromArray(
	[
		A5($author$project$Icon$R, 8, 8, 14, 14, 2),
		$author$project$Icon$P('M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2')
	]);
var $author$project$Icon$download = _List_fromArray(
	[
		$author$project$Icon$P('M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'),
		$author$project$Icon$P('m7 10 5 5 5-5'),
		$author$project$Icon$P('M12 15V3')
	]);
var $elm$html$Html$label = _VirtualDom_node('label');
var $elm$html$Html$option = _VirtualDom_node('option');
var $author$project$Icon$pause = _List_fromArray(
	[
		A5($author$project$Icon$R, 14, 4, 4, 16, 1),
		A5($author$project$Icon$R, 6, 4, 4, 16, 1)
	]);
var $elm$html$Html$pre = _VirtualDom_node('pre');
var $author$project$Icon$search = _List_fromArray(
	[
		A3($author$project$Icon$C, 11, 11, 8),
		$author$project$Icon$P('m21 21-4.3-4.3')
	]);
var $elm$html$Html$select = _VirtualDom_node('select');
var $elm$html$Html$Attributes$selected = $elm$html$Html$Attributes$boolProperty('selected');
var $author$project$Icon$wrap = _List_fromArray(
	[
		$author$project$Icon$P('M3 6h18'),
		$author$project$Icon$P('M3 12h15a3 3 0 1 1 0 6h-4'),
		$author$project$Icon$P('m16 16-2 2 2 2'),
		$author$project$Icon$P('M3 18h7')
	]);
var $author$project$Logs$view = function (model) {
	var tool = F4(
		function (label, msg, icon, on) {
			return A2(
				$elm$html$Html$button,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('tool'),
						$elm$html$Html$Attributes$classList(
						_List_fromArray(
							[
								_Utils_Tuple2('on', on)
							])),
						$elm$html$Html$Attributes$type_('button'),
						$elm$html$Html$Events$onClick(msg),
						A2($elm$html$Html$Attributes$attribute, 'aria-label', label),
						$elm$html$Html$Attributes$title(label)
					]),
				_List_fromArray(
					[
						A2($author$project$Icon$viewSized, 16, icon)
					]));
		});
	var text_ = $author$project$Logs$shown(model);
	var scrollDecoder = A4(
		$elm$json$Json$Decode$map3,
		F3(
			function (h, t, c) {
				return $author$project$Logs$Scrolled(((h - t) - c) < 24);
			}),
		A2(
			$elm$json$Json$Decode$at,
			_List_fromArray(
				['target', 'scrollHeight']),
			$elm$json$Json$Decode$float),
		A2(
			$elm$json$Json$Decode$at,
			_List_fromArray(
				['target', 'scrollTop']),
			$elm$json$Json$Decode$float),
		A2(
			$elm$json$Json$Decode$at,
			_List_fromArray(
				['target', 'clientHeight']),
			$elm$json$Json$Decode$float));
	var filtered = $elm$core$String$trim(model.aL) !== '';
	var hidden = filtered ? ($elm$core$List$length(
		$elm$core$String$lines(
			A2(
				$elm$core$Maybe$withDefault,
				'',
				$author$project$Page$toMaybe(model.dZ)))) - $elm$core$List$length(
		$elm$core$String$lines(text_))) : 0;
	return A2(
		$elm$html$Html$div,
		_List_fromArray(
			[
				$elm$html$Html$Attributes$class('terminal')
			]),
		_List_fromArray(
			[
				A2(
				$elm$html$Html$div,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('terminal-bar')
					]),
				_List_fromArray(
					[
						A2(
						$elm$html$Html$label,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('filter terminal-filter')
							]),
						_List_fromArray(
							[
								A2($author$project$Icon$viewSized, 15, $author$project$Icon$search),
								A2(
								$elm$html$Html$input,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$type_('search'),
										$elm$html$Html$Attributes$placeholder('Filter lines'),
										A2($elm$html$Html$Attributes$attribute, 'aria-label', 'Filter log lines'),
										$elm$html$Html$Attributes$value(model.aL),
										$elm$html$Html$Events$onInput($author$project$Logs$SetFilter)
									]),
								_List_Nil)
							])),
						A2(
						$elm$html$Html$div,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('terminal-tools')
							]),
						_List_fromArray(
							[
								A4(
								tool,
								model.I ? 'Resume' : 'Pause',
								$author$project$Logs$TogglePause,
								model.I ? $author$project$Icon$play : $author$project$Icon$pause,
								model.I),
								A2(
								$elm$html$Html$select,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('tool-select'),
										A2($elm$html$Html$Attributes$attribute, 'aria-label', 'How many lines to tail'),
										$elm$html$Html$Events$onInput($author$project$Logs$SetLines)
									]),
								A2(
									$elm$core$List$map,
									function (n) {
										return A2(
											$elm$html$Html$option,
											_List_fromArray(
												[
													$elm$html$Html$Attributes$value(
													$elm$core$String$fromInt(n)),
													$elm$html$Html$Attributes$selected(
													_Utils_eq(n, model.aP))
												]),
											_List_fromArray(
												[
													$elm$html$Html$text(
													$elm$core$String$fromInt(n) + ' lines')
												]));
									},
									_List_fromArray(
										[100, 300, 1000, 5000]))),
								A2(
								$elm$html$Html$span,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('grow')
									]),
								_List_Nil),
								A2(
								$elm$html$Html$button,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('tool'),
										$elm$html$Html$Attributes$type_('button'),
										$elm$html$Html$Events$onClick($author$project$Logs$Refresh),
										A2($elm$html$Html$Attributes$attribute, 'aria-label', 'Refresh'),
										$elm$html$Html$Attributes$title('Refresh')
									]),
								_List_fromArray(
									[
										A2(
										$elm$html$Html$span,
										_List_fromArray(
											[
												$elm$html$Html$Attributes$classList(
												_List_fromArray(
													[
														_Utils_Tuple2('spin', model.Q)
													]))
											]),
										_List_fromArray(
											[
												A2($author$project$Icon$viewSized, 16, $author$project$Icon$restart)
											]))
									])),
								A4(tool, 'Wrap lines', $author$project$Logs$ToggleWrap, $author$project$Icon$wrap, model.a1),
								A4(tool, 'Copy logs', $author$project$Logs$CopyAll, $author$project$Icon$copy, false),
								A4(tool, 'Download logs', $author$project$Logs$Download, $author$project$Icon$download, false)
							]))
					])),
				A2(
				$elm$html$Html$div,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('terminal-status')
					]),
				_List_fromArray(
					[
						A2(
						$elm$html$Html$span,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('dot'),
								$elm$html$Html$Attributes$class(
								model.I ? 'idle' : 'good live')
							]),
						_List_Nil),
						$elm$html$Html$text(
						model.I ? 'paused' : 'live'),
						A2(
						$author$project$Ui$viewIf,
						filtered,
						$elm$html$Html$text(
							' · ' + ($elm$core$String$fromInt(hidden) + ' lines hidden')))
					])),
				function () {
				var _v0 = model.dZ;
				if (_v0.$ === 2) {
					var e = _v0.a;
					return A2(
						$elm$html$Html$div,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('pad')
							]),
						_List_fromArray(
							[
								A3(
								$author$project$Ui$errorNote,
								'logs',
								e,
								$elm$core$Maybe$Just($author$project$Logs$Refresh))
							]));
				} else {
					return $author$project$Ui$none;
				}
			}(),
				A2(
				$elm$html$Html$div,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('terminal-body')
					]),
				_List_fromArray(
					[
						A2(
						$elm$html$Html$pre,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$id(
								$author$project$Logs$logId(model)),
								$elm$html$Html$Attributes$class('log'),
								$elm$html$Html$Attributes$classList(
								_List_fromArray(
									[
										_Utils_Tuple2('nowrap', !model.a1)
									])),
								A2($elm$html$Html$Events$on, 'scroll', scrollDecoder)
							]),
						_List_fromArray(
							[
								$elm$html$Html$text(
								function () {
									var _v1 = model.dZ;
									if (!_v1.$) {
										return 'loading…';
									} else {
										return $elm$core$String$isEmpty(text_) ? (filtered ? '(no lines match the filter)' : '(no logs yet)') : text_;
									}
								}())
							])),
						A2(
						$author$project$Ui$viewIf,
						!model.aR,
						A2(
							$elm$html$Html$button,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('latest'),
									$elm$html$Html$Attributes$type_('button'),
									$elm$html$Html$Events$onClick($author$project$Logs$Latest)
								]),
							_List_fromArray(
								[
									A2($author$project$Icon$viewSized, 14, $author$project$Icon$arrowDown),
									$elm$html$Html$text('Latest')
								])))
					]))
			]));
};
var $author$project$Pages$App$view = F2(
	function (ctx, model) {
		var backLink = $elm$core$Maybe$Just(
			_Utils_Tuple2('/', 'Apps'));
		var _v0 = model.af;
		switch (_v0.$) {
			case 0:
				return A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('page')
						]),
					_List_fromArray(
						[
							$author$project$Ui$pageHead(
							{
								cY: _List_Nil,
								c5: backLink,
								d$: _List_Nil,
								eE: _List_fromArray(
									[
										$elm$html$Html$text(model.cm)
									])
							}),
							$author$project$Ui$skeleton('48px'),
							$author$project$Ui$skeleton('220px')
						]));
			case 2:
				var e = _v0.a;
				return A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('page')
						]),
					_List_fromArray(
						[
							$author$project$Ui$pageHead(
							{
								cY: _List_Nil,
								c5: backLink,
								d$: _List_Nil,
								eE: _List_fromArray(
									[
										$elm$html$Html$text(model.cm)
									])
							}),
							A3(
							$author$project$Ui$errorNote,
							'app “' + (model.cm + '”'),
							e,
							$elm$core$Maybe$Just($author$project$Pages$App$Retry))
						]));
			default:
				var app = _v0.a;
				return A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('page')
						]),
					_List_fromArray(
						[
							$author$project$Ui$pageHead(
							{
								cY: _List_Nil,
								c5: backLink,
								d$: _List_fromArray(
									[
										$author$project$Ui$statusChip(app.cH),
										A2(
										$elm$html$Html$a,
										_List_fromArray(
											[
												$elm$html$Html$Attributes$class('meta-link'),
												$elm$html$Html$Attributes$href(app.bZ),
												$elm$html$Html$Attributes$target('_blank'),
												$elm$html$Html$Attributes$rel('noopener noreferrer')
											]),
										_List_fromArray(
											[
												$elm$html$Html$text(
												$author$project$Format$host(app.bZ)),
												A2($author$project$Icon$viewSized, 13, $author$project$Icon$external)
											]))
									]),
								eE: _List_fromArray(
									[
										$elm$html$Html$text(app.cm)
									])
							}),
							A2($author$project$Pages$App$actionBar, model, app),
							$author$project$Pages$App$tabBar(model),
							A2(
							$elm$html$Html$div,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('tab-body'),
									A2($elm$html$Html$Attributes$attribute, 'role', 'tabpanel')
								]),
							function () {
								var _v1 = model.K;
								switch (_v1) {
									case 0:
										return A3($author$project$Pages$App$overview, ctx, model, app);
									case 1:
										return _List_fromArray(
											[
												A3($author$project$Pages$App$deploysSection, ctx, model, app)
											]);
									case 2:
										return _List_fromArray(
											[
												function () {
												var _v2 = model.T;
												if (!_v2.$) {
													var l = _v2.a;
													return A2(
														$elm$html$Html$map,
														$author$project$Pages$App$LogsMsg,
														$author$project$Logs$view(l));
												} else {
													return $author$project$Ui$none;
												}
											}()
											]);
									case 3:
										return _List_fromArray(
											[
												A3($author$project$Pages$App$backupsSection, ctx, model, app)
											]);
									default:
										return _List_fromArray(
											[
												$author$project$Pages$App$envSection(model),
												$author$project$Pages$App$domainsSection(model),
												$author$project$Pages$App$healthCheckSection(model),
												$author$project$Pages$App$dangerZone(model)
											]);
								}
							}())
						]));
		}
	});
var $author$project$Pages$Backups$Run = {$: 3};
var $author$project$Pages$Backups$PickApp = function (a) {
	return {$: 5, a: a};
};
var $author$project$Pages$Backups$Retry = {$: 6};
var $elm$core$Set$fromList = function (list) {
	return A3($elm$core$List$foldl, $elm$core$Set$insert, $elm$core$Set$empty, list);
};
var $elm$core$List$sortBy = _List_sortBy;
var $author$project$Pages$Backups$catalogSection = F2(
	function (ctx, model) {
		var _v0 = model.aG;
		switch (_v0.$) {
			case 0:
				return A2(
					$author$project$Ui$section,
					{y: $elm$core$Maybe$Nothing, A: true, eE: 'Catalog'},
					_List_fromArray(
						[
							$author$project$Ui$skeletonRows(4)
						]));
			case 2:
				var e = _v0.a;
				return A2(
					$author$project$Ui$section,
					{y: $elm$core$Maybe$Nothing, A: false, eE: 'Catalog'},
					_List_fromArray(
						[
							A3(
							$author$project$Ui$errorNote,
							'the backup catalog',
							e,
							$elm$core$Maybe$Just($author$project$Pages$Backups$Retry))
						]));
			default:
				if (!_v0.a.b) {
					return A2(
						$author$project$Ui$section,
						{y: $elm$core$Maybe$Nothing, A: false, eE: 'Catalog'},
						_List_fromArray(
							[
								$author$project$Ui$empty('No backups recorded yet. The catalog fills in as backups run.')
							]));
				} else {
					var all = _v0.a;
					var rows = A2(
						$elm$core$List$sortBy,
						function (b) {
							return -A2(
								$elm$core$Maybe$withDefault,
								0,
								$author$project$Format$parseTime(b.bH));
						},
						A2(
							$elm$core$List$filter,
							function (b) {
								return (model.af === 'all') || _Utils_eq(b.c0, model.af);
							},
							all));
					var total = $elm$core$List$sum(
						A2(
							$elm$core$List$map,
							function ($) {
								return $.cF;
							},
							rows));
					var names = $elm$core$Set$toList(
						$elm$core$Set$fromList(
							A2(
								$elm$core$List$map,
								function ($) {
									return $.c0;
								},
								all)));
					return A2(
						$author$project$Ui$section,
						{
							y: $elm$core$Maybe$Just(
								A2(
									$elm$html$Html$select,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('pill-select'),
											A2($elm$html$Html$Attributes$attribute, 'aria-label', 'Filter by app'),
											$elm$html$Html$Events$onInput($author$project$Pages$Backups$PickApp)
										]),
									A2(
										$elm$core$List$cons,
										A2(
											$elm$html$Html$option,
											_List_fromArray(
												[
													$elm$html$Html$Attributes$value('all'),
													$elm$html$Html$Attributes$selected(model.af === 'all')
												]),
											_List_fromArray(
												[
													$elm$html$Html$text('All apps')
												])),
										A2(
											$elm$core$List$map,
											function (n) {
												return A2(
													$elm$html$Html$option,
													_List_fromArray(
														[
															$elm$html$Html$Attributes$value(n),
															$elm$html$Html$Attributes$selected(
															_Utils_eq(model.af, n))
														]),
													_List_fromArray(
														[
															$elm$html$Html$text(n)
														]));
											},
											names)))),
							A: true,
							eE: A3(
								$author$project$Format$plural,
								$elm$core$List$length(rows),
								'file',
								'files') + (' · ' + $author$project$Format$bytes(total))
						},
						_List_fromArray(
							[
								A2(
								$elm$html$Html$ul,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('rows')
									]),
								A2(
									$elm$core$List$indexedMap,
									F2(
										function (i, b) {
											return A2(
												$elm$html$Html$li,
												_List_fromArray(
													[
														$elm$html$Html$Attributes$class('row catalog-row'),
														$author$project$Ui$stagger(i)
													]),
												_List_fromArray(
													[
														A2(
														$elm$html$Html$a,
														_List_fromArray(
															[
																$elm$html$Html$Attributes$class('strong catalog-app'),
																$elm$html$Html$Attributes$href(
																A2($author$project$Route$appTabHref, b.c0, 3))
															]),
														_List_fromArray(
															[
																$elm$html$Html$text(b.c0)
															])),
														A2(
														$elm$html$Html$span,
														_List_fromArray(
															[
																$elm$html$Html$Attributes$class('mono ellipsis catalog-key'),
																$elm$html$Html$Attributes$title(b.bM)
															]),
														_List_fromArray(
															[
																$elm$html$Html$text(b.bM)
															])),
														A2(
														$elm$html$Html$span,
														_List_fromArray(
															[
																$elm$html$Html$Attributes$class('catalog-size')
															]),
														_List_fromArray(
															[
																$elm$html$Html$text(
																$author$project$Format$bytes(b.cF))
															])),
														A2(
														$elm$html$Html$span,
														_List_fromArray(
															[
																$elm$html$Html$Attributes$class('catalog-age')
															]),
														_List_fromArray(
															[
																A2($author$project$Ui$time, ctx, b.bH)
															]))
													]));
										}),
									rows))
							]));
				}
		}
	});
var $author$project$Pages$Backups$statusCard = F2(
	function (ctx, model) {
		var report = A2(
			$elm$core$Maybe$andThen,
			function ($) {
				return $.dU;
			},
			$author$project$Page$toMaybe(model.bB));
		var failed = A2(
			$elm$core$Maybe$withDefault,
			_List_Nil,
			A2(
				$elm$core$Maybe$map,
				function ($) {
					return $.dC;
				},
				report));
		return A2(
			$author$project$Ui$section,
			{y: $elm$core$Maybe$Nothing, A: false, eE: 'Status'},
			_List_fromArray(
				[
					A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('duo')
						]),
					_List_fromArray(
						[
							A2(
							$elm$html$Html$div,
							_List_Nil,
							_List_fromArray(
								[
									A2(
									$elm$html$Html$p,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('eyebrow')
										]),
									_List_fromArray(
										[
											$elm$html$Html$text('Last clean day')
										])),
									A2(
									$elm$html$Html$p,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('big-number')
										]),
									_List_fromArray(
										[
											$elm$html$Html$text(
											A2(
												$elm$core$Maybe$withDefault,
												'—',
												A2(
													$elm$core$Maybe$map,
													$author$project$Format$day(ctx.Z),
													A2(
														$elm$core$Maybe$andThen,
														function ($) {
															return $.dO;
														},
														$author$project$Page$toMaybe(model.bB)))))
										]))
								])),
							A2(
							$elm$html$Html$div,
							_List_Nil,
							_List_fromArray(
								[
									A2(
									$elm$html$Html$p,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('eyebrow')
										]),
									_List_fromArray(
										[
											$elm$html$Html$text('Last run')
										])),
									function () {
									if (!report.$) {
										var r = report.a;
										return A2(
											$elm$html$Html$div,
											_List_Nil,
											_List_fromArray(
												[
													A2(
													$elm$html$Html$p,
													_List_fromArray(
														[
															$elm$html$Html$Attributes$class('big-number with-dot')
														]),
													_List_fromArray(
														[
															$author$project$Ui$statusDot(
															$elm$core$List$isEmpty(failed) ? 'succeeded' : 'failed'),
															A2($author$project$Ui$time, ctx, r.ej)
														])),
													A2(
													$elm$html$Html$p,
													_List_fromArray(
														[
															$elm$html$Html$Attributes$class('small muted')
														]),
													_List_fromArray(
														[
															$elm$html$Html$text(
															$elm$core$String$fromInt(
																$elm$core$List$length(r.ez)) + ' ok'),
															A2(
															$author$project$Ui$viewIf,
															!$elm$core$List$isEmpty(failed),
															A2(
																$elm$html$Html$span,
																_List_fromArray(
																	[
																		$elm$html$Html$Attributes$class('bad-text')
																	]),
																_List_fromArray(
																	[
																		$elm$html$Html$text(
																		' · ' + ($elm$core$String$fromInt(
																			$elm$core$List$length(failed)) + ' failed'))
																	])))
														]))
												]));
									} else {
										return A2(
											$elm$html$Html$p,
											_List_fromArray(
												[
													$elm$html$Html$Attributes$class('big-number')
												]),
											_List_fromArray(
												[
													$elm$html$Html$text('—')
												]));
									}
								}()
								]))
						])),
					A2(
					$author$project$Ui$viewIf,
					!$elm$core$List$isEmpty(failed),
					A2(
						$elm$html$Html$ul,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('failures')
							]),
						A2(
							$elm$core$List$map,
							function (_v1) {
								var name = _v1.a;
								var err = _v1.b;
								return A2(
									$elm$html$Html$li,
									_List_Nil,
									_List_fromArray(
										[
											A2(
											$elm$html$Html$a,
											_List_fromArray(
												[
													$elm$html$Html$Attributes$class('strong'),
													$elm$html$Html$Attributes$href(
													A2($author$project$Route$appTabHref, name, 3))
												]),
											_List_fromArray(
												[
													$elm$html$Html$text(name)
												])),
											$elm$html$Html$text(': ' + err)
										]));
							},
							failed))),
					$author$project$Ui$hint(
					_List_fromArray(
						[
							$elm$html$Html$text('A day is only stamped once every app backs up with zero failures. To roll one app back to a date, open the app\'s Backups tab. Full disaster recovery is '),
							A2(
							$elm$html$Html$code,
							_List_Nil,
							_List_fromArray(
								[
									$elm$html$Html$text('lh restore --yes')
								])),
							$elm$html$Html$text('.')
						]))
				]));
	});
var $author$project$Pages$Backups$view = F2(
	function (ctx, model) {
		return A2(
			$elm$html$Html$div,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('page')
				]),
			_List_fromArray(
				[
					$author$project$Ui$pageHead(
					{
						cY: _List_fromArray(
							[
								A3(
								$author$project$Ui$btn,
								'primary',
								{m: false, v: model.aS, _: $author$project$Pages$Backups$Run},
								_List_fromArray(
									[
										A2($author$project$Icon$viewSized, 16, $author$project$Icon$backups),
										$elm$html$Html$text(
										model.aS ? 'Running…' : 'Run backup now')
									]))
							]),
						c5: $elm$core$Maybe$Nothing,
						d$: _List_fromArray(
							[
								$elm$html$Html$text('Daily snapshots of every app\'s /data to S3, kept for 14 days.')
							]),
						eE: _List_fromArray(
							[
								$elm$html$Html$text('Backups')
							])
					}),
					A2($author$project$Pages$Backups$statusCard, ctx, model),
					A2($author$project$Pages$Backups$catalogSection, ctx, model)
				]));
	});
var $author$project$Pages$Dashboard$Hover = function (a) {
	return {$: 8, a: a};
};
var $author$project$Pages$Dashboard$Filter = function (a) {
	return {$: 7, a: a};
};
var $author$project$Pages$Dashboard$Retry = {$: 13};
var $author$project$Pages$Dashboard$Arm = function (a) {
	return {$: 9, a: a};
};
var $author$project$Pages$Dashboard$Do = F2(
	function (a, b) {
		return {$: 11, a: a, b: b};
	});
var $author$project$Pages$Dashboard$Restart = 2;
var $author$project$Pages$Dashboard$Start = 0;
var $author$project$Pages$Dashboard$Stop = 1;
var $author$project$Pages$Dashboard$appHref = function (name) {
	return A2($author$project$Route$appTabHref, name, 0);
};
var $author$project$Ui$iconLink = F3(
	function (label, url, icon) {
		return A2(
			$elm$html$Html$a,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('icon-btn'),
					$elm$html$Html$Attributes$href(url),
					$elm$html$Html$Attributes$target('_blank'),
					$elm$html$Html$Attributes$rel('noopener noreferrer'),
					A2($elm$html$Html$Attributes$attribute, 'aria-label', label),
					$elm$html$Html$Attributes$title(label)
				]),
			_List_fromArray(
				[
					$author$project$Icon$view(icon)
				]));
	});
var $author$project$Pages$Dashboard$appRow = F4(
	function (ctx, model, i, app) {
		var running = app.cH === 'running';
		var busy = A2($elm$core$Set$member, app.cm, model.m);
		return A2(
			$elm$html$Html$li,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('row app-row'),
					$elm$html$Html$Attributes$classList(
					_List_fromArray(
						[
							_Utils_Tuple2('is-busy', busy)
						])),
					$author$project$Ui$stagger(i)
				]),
			_List_fromArray(
				[
					A2(
					$elm$html$Html$a,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('row-main'),
							$elm$html$Html$Attributes$href(
							$author$project$Pages$Dashboard$appHref(app.cm))
						]),
					_List_fromArray(
						[
							$author$project$Ui$statusDot(app.cH),
							A2(
							$elm$html$Html$div,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('grow')
								]),
							_List_fromArray(
								[
									A2(
									$elm$html$Html$div,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('row-title')
										]),
									_List_fromArray(
										[
											A2(
											$elm$html$Html$span,
											_List_fromArray(
												[
													$elm$html$Html$Attributes$class('name')
												]),
											_List_fromArray(
												[
													$elm$html$Html$text(app.cm)
												])),
											A2(
											$author$project$Ui$viewIf,
											!running,
											A2(
												$elm$html$Html$span,
												_List_fromArray(
													[
														$elm$html$Html$Attributes$class(
														'state-word ' + $author$project$Ui$statusTone(app.cH))
													]),
												_List_fromArray(
													[
														$elm$html$Html$text(app.cH)
													])))
										])),
									A2(
									$elm$html$Html$div,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('row-sub')
										]),
									_List_fromArray(
										[
											A2(
											$elm$html$Html$span,
											_List_fromArray(
												[
													$elm$html$Html$Attributes$class('wide-only')
												]),
											_List_fromArray(
												[
													$elm$html$Html$text(
													$author$project$Format$host(app.bZ)),
													$elm$html$Html$text(' · ')
												])),
											function () {
											var _v0 = app.dR;
											if (!_v0.$) {
												var status = _v0.a;
												return A2(
													$elm$html$Html$span,
													_List_Nil,
													_List_fromArray(
														[
															(status === 'succeeded') ? $elm$html$Html$text('deployed ') : A2(
															$elm$html$Html$span,
															_List_fromArray(
																[
																	$elm$html$Html$Attributes$class(
																	'state-word ' + $author$project$Ui$statusTone(status))
																]),
															_List_fromArray(
																[
																	$elm$html$Html$text(
																	A3($elm$core$String$replace, '_', ' ', status) + ' ')
																])),
															function () {
															var _v1 = app.dQ;
															if (!_v1.$) {
																var sha = _v1.a;
																return A2(
																	$elm$html$Html$span,
																	_List_fromArray(
																		[
																			$elm$html$Html$Attributes$class('mono')
																		]),
																	_List_fromArray(
																		[
																			$elm$html$Html$text(
																			$author$project$Format$shortSha(sha) + ' ')
																		]));
															} else {
																return $author$project$Ui$none;
															}
														}(),
															function () {
															var _v2 = app.dP;
															if (!_v2.$) {
																var t = _v2.a;
																return A2($author$project$Ui$time, ctx, t);
															} else {
																return $author$project$Ui$none;
															}
														}()
														]));
											} else {
												return $elm$html$Html$text('never deployed');
											}
										}()
										]))
								]))
						])),
					A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('row-actions wide-only')
						]),
					_List_fromArray(
						[
							running ? $author$project$Ui$confirm(
							{
								bl: $elm$core$Maybe$Nothing,
								bm: $author$project$Pages$Dashboard$Arm,
								g: model.g,
								bo: 'Stop ' + (app.cm + '?'),
								v: busy,
								bM: 'stop:' + app.cm,
								br: 'ghost sm',
								aq: _List_fromArray(
									[
										A2($author$project$Icon$viewSized, 14, $author$project$Icon$stop),
										$elm$html$Html$text('Stop')
									]),
								bt: A2($author$project$Pages$Dashboard$Do, 1, app.cm)
							}) : A3(
							$author$project$Ui$btn,
							'ghost sm',
							{
								m: false,
								v: busy,
								_: A2($author$project$Pages$Dashboard$Do, 0, app.cm)
							},
							_List_fromArray(
								[
									A2($author$project$Icon$viewSized, 14, $author$project$Icon$play),
									$elm$html$Html$text('Start')
								])),
							A3(
							$author$project$Ui$btn,
							'ghost sm',
							{
								m: false,
								v: busy,
								_: A2($author$project$Pages$Dashboard$Do, 2, app.cm)
							},
							_List_fromArray(
								[
									A2(
									$elm$html$Html$span,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$classList(
											_List_fromArray(
												[
													_Utils_Tuple2('spin', busy)
												]))
										]),
									_List_fromArray(
										[
											A2($author$project$Icon$viewSized, 14, $author$project$Icon$restart)
										])),
									$elm$html$Html$text('Restart')
								]))
						])),
					A3(
					$author$project$Ui$iconLink,
					'Open ' + $author$project$Format$host(app.bZ),
					app.bZ,
					$author$project$Icon$external)
				]));
	});
var $author$project$Pages$Dashboard$appsSection = F2(
	function (ctx, model) {
		var _v0 = model.O;
		switch (_v0.$) {
			case 0:
				return A2(
					$author$project$Ui$section,
					{y: $elm$core$Maybe$Nothing, A: true, eE: 'Apps'},
					_List_fromArray(
						[
							$author$project$Ui$skeletonRows(3)
						]));
			case 2:
				var e = _v0.a;
				return A2(
					$author$project$Ui$section,
					{y: $elm$core$Maybe$Nothing, A: false, eE: 'Apps'},
					_List_fromArray(
						[
							A3(
							$author$project$Ui$errorNote,
							'apps',
							e,
							$elm$core$Maybe$Just($author$project$Pages$Dashboard$Retry))
						]));
			default:
				if (!_v0.a.b) {
					return A2(
						$author$project$Ui$section,
						{y: $elm$core$Maybe$Nothing, A: false, eE: 'Getting started'},
						_List_fromArray(
							[
								A2(
								$elm$html$Html$p,
								_List_Nil,
								_List_fromArray(
									[
										$elm$html$Html$text('No apps yet.')
									])),
								$author$project$Ui$hint(
								_List_fromArray(
									[
										$elm$html$Html$text('Run '),
										A2(
										$elm$html$Html$code,
										_List_Nil,
										_List_fromArray(
											[
												$elm$html$Html$text('lh create <app> --repo owner/name')
											])),
										$elm$html$Html$text(', then '),
										A2(
										$elm$html$Html$code,
										_List_Nil,
										_List_fromArray(
											[
												$elm$html$Html$text('git push')
											])),
										$elm$html$Html$text(' to deploy.')
									]))
							]));
				} else {
					var apps = _v0.a;
					var needle = $elm$core$String$toLower(
						$elm$core$String$trim(model.aL));
					var visible = (needle === '') ? apps : A2(
						$elm$core$List$filter,
						function (a) {
							return A2(
								$elm$core$String$contains,
								needle,
								$elm$core$String$toLower(a.cm)) || A2($elm$core$String$contains, needle, a.cH);
						},
						apps);
					return A2(
						$author$project$Ui$section,
						{
							y: ($elm$core$List$length(apps) > 4) ? $elm$core$Maybe$Just(
								A2(
									$elm$html$Html$label,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('filter')
										]),
									_List_fromArray(
										[
											A2($author$project$Icon$viewSized, 15, $author$project$Icon$search),
											A2(
											$elm$html$Html$input,
											_List_fromArray(
												[
													$elm$html$Html$Attributes$type_('search'),
													$elm$html$Html$Attributes$placeholder('Filter'),
													A2($elm$html$Html$Attributes$attribute, 'aria-label', 'Filter apps'),
													$elm$html$Html$Attributes$value(model.aL),
													$elm$html$Html$Events$onInput($author$project$Pages$Dashboard$Filter)
												]),
											_List_Nil)
										]))) : $elm$core$Maybe$Nothing,
							A: true,
							eE: A3(
								$author$project$Format$plural,
								$elm$core$List$length(apps),
								'app',
								'apps')
						},
						_List_fromArray(
							[
								$elm$core$List$isEmpty(visible) ? $author$project$Ui$empty('No apps match “' + (model.aL + '”.')) : A2(
								$elm$html$Html$ul,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('rows')
									]),
								A2(
									$elm$core$List$indexedMap,
									A2($author$project$Pages$Dashboard$appRow, ctx, model),
									visible))
							]));
				}
		}
	});
var $elm$core$List$intersperse = F2(
	function (sep, xs) {
		if (!xs.b) {
			return _List_Nil;
		} else {
			var hd = xs.a;
			var tl = xs.b;
			var step = F2(
				function (x, rest) {
					return A2(
						$elm$core$List$cons,
						sep,
						A2($elm$core$List$cons, x, rest));
				});
			var spersed = A3($elm$core$List$foldr, step, _List_Nil, tl);
			return A2($elm$core$List$cons, hd, spersed);
		}
	});
var $author$project$Pages$Dashboard$isDown = function (a) {
	return (a.cH === 'failed') || (a.cH === 'crashed');
};
var $author$project$Pages$Dashboard$downBanner = function (model) {
	var _v0 = model.O;
	if (_v0.$ === 1) {
		var apps = _v0.a;
		var _v1 = A2($elm$core$List$filter, $author$project$Pages$Dashboard$isDown, apps);
		if (!_v1.b) {
			return $author$project$Ui$none;
		} else {
			var down = _v1;
			return A2(
				$elm$html$Html$div,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('banner bad'),
						A2($elm$html$Html$Attributes$attribute, 'role', 'alert')
					]),
				_List_fromArray(
					[
						$author$project$Icon$view($author$project$Icon$alert),
						A2(
						$elm$html$Html$p,
						_List_Nil,
						_Utils_ap(
							A2(
								$elm$core$List$intersperse,
								$elm$html$Html$text(', '),
								A2(
									$elm$core$List$map,
									function (a) {
										return A2(
											$elm$html$Html$a,
											_List_fromArray(
												[
													$elm$html$Html$Attributes$href(
													$author$project$Pages$Dashboard$appHref(a.cm)),
													$elm$html$Html$Attributes$class('strong')
												]),
											_List_fromArray(
												[
													$elm$html$Html$text(a.cm)
												]));
									},
									down)),
							_List_fromArray(
								[
									$elm$html$Html$text(
									($elm$core$List$length(down) === 1) ? ' is down. Open it for logs and deploys.' : ' are down. Open one for logs and deploys.')
								])))
					]));
		}
	} else {
		return $author$project$Ui$none;
	}
};
var $elm$svg$Svg$radialGradient = $elm$svg$Svg$trustedNode('radialGradient');
var $author$project$Beacon$view = function (tone) {
	return A2(
		$elm$svg$Svg$svg,
		_List_fromArray(
			[
				$elm$svg$Svg$Attributes$class('beacon ' + tone),
				$elm$svg$Svg$Attributes$viewBox('0 0 100 100'),
				A2($elm$html$Html$Attributes$attribute, 'aria-hidden', 'true')
			]),
		_Utils_ap(
			_List_fromArray(
				[
					A2(
					$elm$svg$Svg$defs,
					_List_Nil,
					_List_fromArray(
						[
							A2(
							$elm$svg$Svg$radialGradient,
							_List_fromArray(
								[
									$elm$svg$Svg$Attributes$id('beacon-glow')
								]),
							_List_fromArray(
								[
									A2(
									$elm$svg$Svg$stop,
									_List_fromArray(
										[
											$elm$svg$Svg$Attributes$offset('0%'),
											$elm$svg$Svg$Attributes$class('glow-in')
										]),
									_List_Nil),
									A2(
									$elm$svg$Svg$stop,
									_List_fromArray(
										[
											$elm$svg$Svg$Attributes$offset('100%'),
											$elm$svg$Svg$Attributes$class('glow-out')
										]),
									_List_Nil)
								]))
						])),
					A2(
					$elm$svg$Svg$circle,
					_List_fromArray(
						[
							$elm$svg$Svg$Attributes$cx('50'),
							$elm$svg$Svg$Attributes$cy('29'),
							$elm$svg$Svg$Attributes$r('34'),
							$elm$svg$Svg$Attributes$fill('url(#beacon-glow)'),
							$elm$svg$Svg$Attributes$class('beacon-halo')
						]),
					_List_Nil),
					A2(
					$elm$svg$Svg$g,
					_List_fromArray(
						[
							$elm$svg$Svg$Attributes$class('beacon-beam')
						]),
					_List_fromArray(
						[
							A2(
							$elm$svg$Svg$polygon,
							_List_fromArray(
								[
									$elm$svg$Svg$Attributes$points('50,29 -40,6 -40,52'),
									$elm$svg$Svg$Attributes$class('lh-ray')
								]),
							_List_Nil),
							A2(
							$elm$svg$Svg$polygon,
							_List_fromArray(
								[
									$elm$svg$Svg$Attributes$points('50,29 140,6 140,52'),
									$elm$svg$Svg$Attributes$class('lh-ray')
								]),
							_List_Nil)
						]))
				]),
			$author$project$Beacon$tower));
};
var $author$project$Pages$Dashboard$hero = F2(
	function (_v0, model) {
		var _v1 = function () {
			var _v2 = model.O;
			switch (_v2.$) {
				case 1:
					var apps = _v2.a;
					var running = $elm$core$List$length(
						A2(
							$elm$core$List$filter,
							function (a) {
								return a.cH === 'running';
							},
							apps));
					var down = $elm$core$List$length(
						A2($elm$core$List$filter, $author$project$Pages$Dashboard$isDown, apps));
					var stopped = ($elm$core$List$length(apps) - running) - down;
					var parts = A2(
						$elm$core$List$filterMap,
						$elm$core$Basics$identity,
						_List_fromArray(
							[
								$elm$core$Maybe$Just(
								$elm$core$String$fromInt(running) + ' running'),
								(stopped > 0) ? $elm$core$Maybe$Just(
								$elm$core$String$fromInt(stopped) + ' stopped') : $elm$core$Maybe$Nothing,
								(down > 0) ? $elm$core$Maybe$Just(
								$elm$core$String$fromInt(down) + ' down') : $elm$core$Maybe$Nothing
							]));
					return $elm$core$List$isEmpty(apps) ? _Utils_Tuple3('idle', 'Ready for your first app', 'Create one with lh create, then git push.') : ((down > 0) ? _Utils_Tuple3(
						'bad',
						A3($author$project$Format$plural, down, 'app is down', 'apps are down'),
						A2($elm$core$String$join, ' · ', parts)) : (_Utils_eq(
						running,
						$elm$core$List$length(apps)) ? _Utils_Tuple3(
						'good',
						(running === 1) ? 'Your app is running' : ('All ' + ($elm$core$String$fromInt(running) + ' apps running')),
						'Everything is lit.') : _Utils_Tuple3(
						'good',
						A2($elm$core$String$join, ' · ', parts),
						A3(
							$author$project$Format$plural,
							$elm$core$List$length(apps),
							'app',
							'apps') + ' on this server')));
				case 0:
					return _Utils_Tuple3('idle', 'Checking on your apps…', '');
				default:
					return _Utils_Tuple3('bad', 'Can\'t reach the server', 'Pull to retry, or check your connection.');
			}
		}();
		var tone = _v1.a;
		var headline = _v1.b;
		var sub = _v1.c;
		return A2(
			$elm$html$Html$div,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('hero ' + tone)
				]),
			_List_fromArray(
				[
					$author$project$Beacon$view(tone),
					A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('hero-text')
						]),
					_List_fromArray(
						[
							A2(
							$elm$html$Html$p,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('eyebrow')
								]),
							_List_fromArray(
								[
									$elm$html$Html$text('litehouse')
								])),
							A2(
							$elm$html$Html$h1,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('hero-title')
								]),
							_List_fromArray(
								[
									$elm$html$Html$text(headline)
								])),
							A2(
							$author$project$Ui$viewIf,
							sub !== '',
							A2(
								$elm$html$Html$p,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('hero-sub')
									]),
								_List_fromArray(
									[
										$elm$html$Html$text(sub)
									])))
						]))
				]));
	});
var $author$project$Icon$help = _List_fromArray(
	[
		A3($author$project$Icon$C, 12, 12, 10),
		$author$project$Icon$P('M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3'),
		$author$project$Icon$P('M12 17h.01')
	]);
var $author$project$Icon$xCircle = _List_fromArray(
	[
		A3($author$project$Icon$C, 12, 12, 10),
		$author$project$Icon$P('m15 9-6 6'),
		$author$project$Icon$P('m9 9 6 6')
	]);
var $author$project$Ui$statusIcon = F2(
	function (size, status) {
		var _v0 = function () {
			switch (status) {
				case 0:
					return _Utils_Tuple3('good', $author$project$Icon$checkCircle, 'ok');
				case 1:
					return _Utils_Tuple3('warn', $author$project$Icon$alert, 'warning');
				case 2:
					return _Utils_Tuple3('bad', $author$project$Icon$xCircle, 'failing');
				default:
					return _Utils_Tuple3('idle', $author$project$Icon$help, 'not checked');
			}
		}();
		var tone = _v0.a;
		var icon = _v0.b;
		var label = _v0.c;
		return A2(
			$elm$html$Html$span,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('status-icon ' + tone),
					A2($elm$html$Html$Attributes$attribute, 'role', 'img'),
					A2($elm$html$Html$Attributes$attribute, 'aria-label', label)
				]),
			_List_fromArray(
				[
					A2($author$project$Icon$viewSized, size, icon)
				]));
	});
var $author$project$Pages$Dashboard$tile = F6(
	function (i, to, icon, label, headline, sub) {
		return A2(
			$elm$html$Html$a,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('pulse-tile'),
					$elm$html$Html$Attributes$href(to),
					$author$project$Ui$stagger(i)
				]),
			_List_fromArray(
				[
					A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('pulse-top')
						]),
					_List_fromArray(
						[
							icon,
							A2(
							$elm$html$Html$span,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('eyebrow')
								]),
							_List_fromArray(
								[
									$elm$html$Html$text(label)
								])),
							A2(
							$elm$html$Html$span,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('pulse-go')
								]),
							_List_fromArray(
								[
									A2($author$project$Icon$viewSized, 16, $author$project$Icon$chevronRight)
								]))
						])),
					A2(
					$elm$html$Html$strong,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('pulse-headline')
						]),
					_List_fromArray(
						[
							$elm$html$Html$text(headline)
						])),
					A2(
					$author$project$Ui$viewIf,
					sub !== '',
					A2(
						$elm$html$Html$span,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('pulse-sub')
							]),
						_List_fromArray(
							[
								$elm$html$Html$text(sub)
							])))
				]));
	});
var $author$project$Pages$Dashboard$pulse = F2(
	function (ctx, model) {
		return A2(
			$elm$html$Html$div,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('pulse')
				]),
			_List_fromArray(
				[
					function () {
					var _v0 = model.ba;
					if (_v0.$ === 1) {
						var h = _v0.a;
						var overall = (h.cM.dB > 0) ? 2 : ((h.cM.eS > 0) ? 1 : ((h.cM.eJ > 0) ? 3 : 0));
						var attention = A2(
							$elm$core$List$filter,
							function (c) {
								return (c.bB === 2) || (c.bB === 1);
							},
							h.dd);
						return A6(
							$author$project$Pages$Dashboard$tile,
							0,
							'/health',
							A2($author$project$Ui$statusIcon, 22, overall),
							'Health',
							$elm$core$List$isEmpty(attention) ? ($elm$core$String$fromInt(h.cM.eb) + (' of ' + ($elm$core$String$fromInt(h.cM.eb + h.cM.eJ) + ' checks pass'))) : (A3(
								$author$project$Format$plural,
								$elm$core$List$length(attention),
								'thing needs',
								'things need') + ' attention'),
							$elm$core$List$isEmpty(attention) ? ((h.cM.eJ > 0) ? ($elm$core$String$fromInt(h.cM.eJ) + ' not checked yet') : 'Firewall, access, updates') : A2(
								$elm$core$String$join,
								' · ',
								A2(
									$elm$core$List$map,
									function ($) {
										return $.eE;
									},
									A2($elm$core$List$take, 2, attention))));
					} else {
						return A6(
							$author$project$Pages$Dashboard$tile,
							0,
							'/health',
							A2($author$project$Ui$statusIcon, 22, 3),
							'Health',
							'Checking…',
							'');
					}
				}(),
					function () {
					var _v1 = model.bB;
					if (_v1.$ === 1) {
						var s = _v1.a;
						var staleDays = A2(
							$elm$core$Maybe$map,
							function (t) {
								return (($elm$time$Time$posixToMillis(ctx.Z) - t) / 86400000) | 0;
							},
							A2(
								$elm$core$Maybe$andThen,
								function (d) {
									return $author$project$Format$parseTime(d + 'T00:00:00Z');
								},
								s.dO));
						var failed = A2(
							$elm$core$Maybe$withDefault,
							_List_Nil,
							A2(
								$elm$core$Maybe$map,
								function ($) {
									return $.dC;
								},
								s.dU));
						var _v2 = s.dU;
						if (!_v2.$) {
							var r = _v2.a;
							return A6(
								$author$project$Pages$Dashboard$tile,
								1,
								'/backups',
								A2(
									$author$project$Ui$statusIcon,
									22,
									(!$elm$core$List$isEmpty(failed)) ? 2 : ((A2($elm$core$Maybe$withDefault, 0, staleDays) >= 2) ? 1 : 0)),
								'Backups',
								$elm$core$List$isEmpty(failed) ? (A3(
									$author$project$Format$plural,
									$elm$core$List$length(r.ez),
									'app',
									'apps') + ' backed up') : ($elm$core$String$fromInt(
									$elm$core$List$length(failed)) + ' failed'),
								_Utils_ap(
									A2($author$project$Format$relative, ctx.Z, r.ej),
									function () {
										if (!staleDays.$) {
											var d = staleDays.a;
											return (d >= 2) ? (' · last clean day ' + ($elm$core$String$fromInt(d) + 'd ago')) : '';
										} else {
											return '';
										}
									}()));
						} else {
							return A6(
								$author$project$Pages$Dashboard$tile,
								1,
								'/backups',
								A2($author$project$Ui$statusIcon, 22, 3),
								'Backups',
								'None yet',
								'Set up S3 in Settings');
						}
					} else {
						return A6(
							$author$project$Pages$Dashboard$tile,
							1,
							'/backups',
							A2($author$project$Ui$statusIcon, 22, 3),
							'Backups',
							'Checking…',
							'');
					}
				}()
				]));
	});
var $author$project$Pages$Dashboard$view = F2(
	function (ctx, model) {
		return A2(
			$elm$html$Html$div,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('page')
				]),
			_List_fromArray(
				[
					A2($author$project$Pages$Dashboard$hero, ctx, model),
					A2($author$project$Pages$Dashboard$pulse, ctx, model),
					$author$project$Pages$Dashboard$downBanner(model),
					A2($author$project$Pages$Dashboard$appsSection, ctx, model),
					A2(
					$author$project$Ui$section,
					{y: $elm$core$Maybe$Nothing, A: true, eE: 'Server · 24h'},
					_List_fromArray(
						[
							function () {
							var _v0 = model.aQ;
							if (_v0.$ === 2) {
								var e = _v0.a;
								return A2(
									$elm$html$Html$div,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('pad')
										]),
									_List_fromArray(
										[
											A3($author$project$Ui$errorNote, 'server metrics', e, $elm$core$Maybe$Nothing)
										]));
							} else {
								return $author$project$Resources$view(
									{
										di: ctx,
										dp: 'Disk',
										cf: model.cf,
										S: 'server',
										bu: $author$project$Pages$Dashboard$Hover,
										eu: A2(
											$elm$core$Maybe$withDefault,
											_List_Nil,
											$author$project$Page$toMaybe(model.aQ))
									});
							}
						}()
						]))
				]));
	});
var $author$project$Pages$Deploy$CopyLog = {$: 3};
var $author$project$Pages$Deploy$CopyText = F2(
	function (a, b) {
		return {$: 4, a: a, b: b};
	});
var $author$project$Pages$Deploy$Retry = {$: 6};
var $author$project$Ui$copyButton = F2(
	function (label, msg) {
		return A2(
			$elm$html$Html$button,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('icon-btn sm'),
					$elm$html$Html$Attributes$type_('button'),
					$elm$html$Html$Events$onClick(msg),
					A2($elm$html$Html$Attributes$attribute, 'aria-label', 'Copy ' + label),
					$elm$html$Html$Attributes$title('Copy ' + label)
				]),
			_List_fromArray(
				[
					A2($author$project$Icon$viewSized, 15, $author$project$Icon$copy)
				]));
	});
var $author$project$Format$duration = F2(
	function (from, to) {
		var _v0 = _Utils_Tuple2(
			$author$project$Format$parseTime(from),
			$author$project$Format$parseTime(to));
		if ((!_v0.a.$) && (!_v0.b.$)) {
			var a = _v0.a.a;
			var b = _v0.b.a;
			var secs = A2(
				$elm$core$Basics$max,
				0,
				$elm$core$Basics$round((b - a) / 1000));
			return $elm$core$Maybe$Just(
				(secs < 60) ? ($elm$core$String$fromInt(secs) + 's') : ($elm$core$String$fromInt((secs / 60) | 0) + ('m ' + ($elm$core$String$fromInt(
					A2($elm$core$Basics$modBy, 60, secs)) + 's'))));
		} else {
			return $elm$core$Maybe$Nothing;
		}
	});
var $author$project$Pages$Deploy$view = F2(
	function (ctx, model) {
		var back = $elm$core$Maybe$Just(
			_Utils_Tuple2(
				A2($author$project$Route$appTabHref, model.cm, 1),
				model.cm));
		var head = F2(
			function (title, meta) {
				return $author$project$Ui$pageHead(
					{cY: _List_Nil, c5: back, d$: meta, eE: title});
			});
		var _v0 = model.ak;
		switch (_v0.$) {
			case 0:
				return A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('page')
						]),
					_List_fromArray(
						[
							A2(
							head,
							_List_fromArray(
								[
									$elm$html$Html$text('Deploy')
								]),
							_List_Nil),
							$author$project$Ui$skeleton('120px'),
							$author$project$Ui$skeleton('260px')
						]));
			case 2:
				var e = _v0.a;
				return A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('page')
						]),
					_List_fromArray(
						[
							A2(
							head,
							_List_fromArray(
								[
									$elm$html$Html$text('Deploy')
								]),
							_List_Nil),
							A3(
							$author$project$Ui$errorNote,
							'this deploy',
							e,
							$elm$core$Maybe$Just($author$project$Pages$Deploy$Retry))
						]));
			default:
				var _v1 = $author$project$Pages$Deploy$current(model);
				if (_v1.$ === 1) {
					return A2(
						$elm$html$Html$div,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('page')
							]),
						_List_fromArray(
							[
								A2(
								head,
								_List_fromArray(
									[
										$elm$html$Html$text('Deploy')
									]),
								_List_Nil),
								$author$project$Ui$empty('That deploy isn\'t among this app\'s last 50.')
							]));
				} else {
					var d = _v1.a;
					return A2(
						$elm$html$Html$div,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('page')
							]),
						_List_fromArray(
							[
								A2(
								head,
								_List_fromArray(
									[
										$elm$html$Html$text('Deploy '),
										A2(
										$elm$html$Html$span,
										_List_fromArray(
											[
												$elm$html$Html$Attributes$class('mono title-id')
											]),
										_List_fromArray(
											[
												$elm$html$Html$text(
												A2($elm$core$String$left, 8, d.S))
											]))
									]),
								_List_fromArray(
									[
										$author$project$Ui$statusChip(d.bB),
										A2(
										$elm$html$Html$span,
										_List_Nil,
										_List_fromArray(
											[
												A2($author$project$Ui$time, ctx, d.bH),
												function () {
												var _v2 = _Utils_Tuple2(
													d.bB !== 'in_progress',
													A2($author$project$Format$duration, d.bH, d.eL));
												if (_v2.a && (!_v2.b.$)) {
													var took = _v2.b.a;
													return $elm$html$Html$text(' · took ' + took);
												} else {
													return $author$project$Ui$none;
												}
											}()
											]))
									])),
								function () {
								var _v3 = d.b8;
								if (!_v3.$) {
									var err = _v3.a;
									return A2(
										$elm$html$Html$div,
										_List_fromArray(
											[
												$elm$html$Html$Attributes$class('banner bad')
											]),
										_List_fromArray(
											[
												A2(
												$elm$html$Html$div,
												_List_Nil,
												_List_fromArray(
													[
														A2(
														$elm$html$Html$p,
														_List_fromArray(
															[
																$elm$html$Html$Attributes$class('eyebrow')
															]),
														_List_fromArray(
															[
																$elm$html$Html$text('Error')
															])),
														A2(
														$elm$html$Html$p,
														_List_fromArray(
															[
																$elm$html$Html$Attributes$class('break')
															]),
														_List_fromArray(
															[
																$elm$html$Html$text(err)
															]))
													]))
											]));
								} else {
									return $author$project$Ui$none;
								}
							}(),
								A2(
								$author$project$Ui$section,
								{y: $elm$core$Maybe$Nothing, A: false, eE: 'Details'},
								_List_fromArray(
									[
										$author$project$Ui$facts(
										A2(
											$elm$core$List$filterMap,
											$elm$core$Basics$identity,
											_List_fromArray(
												[
													A2(
													$elm$core$Maybe$map,
													function (sha) {
														return A2(
															$author$project$Ui$fact,
															'Commit',
															_List_fromArray(
																[
																	A2(
																	$elm$html$Html$span,
																	_List_fromArray(
																		[
																			$elm$html$Html$Attributes$class('fact-line')
																		]),
																	_List_fromArray(
																		[
																			function () {
																			var _v4 = model.eo;
																			if (!_v4.$) {
																				var repo = _v4.a;
																				return A2(
																					$elm$html$Html$a,
																					_List_fromArray(
																						[
																							$elm$html$Html$Attributes$class('mono break'),
																							$elm$html$Html$Attributes$href('https://github.com/' + (repo + ('/commit/' + sha))),
																							$elm$html$Html$Attributes$target('_blank'),
																							$elm$html$Html$Attributes$rel('noopener noreferrer')
																						]),
																					_List_fromArray(
																						[
																							$elm$html$Html$text(sha)
																						]));
																			} else {
																				return A2(
																					$elm$html$Html$span,
																					_List_fromArray(
																						[
																							$elm$html$Html$Attributes$class('mono break')
																						]),
																					_List_fromArray(
																						[
																							$elm$html$Html$text(sha)
																						]));
																			}
																		}(),
																			A2(
																			$author$project$Ui$copyButton,
																			'commit',
																			A2($author$project$Pages$Deploy$CopyText, sha, 'Commit'))
																		]))
																]));
													},
													d.dE),
													$elm$core$Maybe$Just(
													A2(
														$author$project$Ui$fact,
														'Image',
														_List_fromArray(
															[
																A2(
																$elm$html$Html$span,
																_List_fromArray(
																	[
																		$elm$html$Html$Attributes$class('fact-line')
																	]),
																_List_fromArray(
																	[
																		A2(
																		$elm$html$Html$code,
																		_List_fromArray(
																			[
																				$elm$html$Html$Attributes$class('break')
																			]),
																		_List_fromArray(
																			[
																				$elm$html$Html$text(d.cg)
																			])),
																		A2(
																		$author$project$Ui$copyButton,
																		'image',
																		A2($author$project$Pages$Deploy$CopyText, d.cg, 'Image'))
																	]))
															]))),
													$elm$core$Maybe$Just(
													A2(
														$author$project$Ui$fact,
														'Started',
														_List_fromArray(
															[
																$elm$html$Html$text(
																A2($author$project$Format$absolute, ctx.cX, d.bH))
															])))
												])))
									])),
								A2(
								$author$project$Ui$section,
								{
									y: $elm$core$Maybe$Just(
										A3(
											$author$project$Ui$btn,
											'ghost sm',
											{m: false, v: false, _: $author$project$Pages$Deploy$CopyLog},
											_List_fromArray(
												[
													$elm$html$Html$text('Copy')
												]))),
									A: true,
									eE: (d.bB === 'in_progress') ? 'Deploy log · in progress' : 'Deploy log'
								},
								_List_fromArray(
									[
										A2(
										$elm$html$Html$pre,
										_List_fromArray(
											[
												$elm$html$Html$Attributes$id('deploy-log'),
												$elm$html$Html$Attributes$class('log')
											]),
										_List_fromArray(
											[
												$elm$html$Html$text(
												$elm$core$String$isEmpty(d.dZ) ? '(no log recorded for this deploy)' : d.dZ)
											]))
									])),
								function () {
								var _v5 = model.T;
								if (!_v5.$) {
									var l = _v5.a;
									return A2(
										$elm$html$Html$section,
										_List_fromArray(
											[
												$elm$html$Html$Attributes$class('block')
											]),
										_List_fromArray(
											[
												A2(
												$elm$html$Html$div,
												_List_fromArray(
													[
														$elm$html$Html$Attributes$class('block-head')
													]),
												_List_fromArray(
													[
														A2(
														$elm$html$Html$h2,
														_List_Nil,
														_List_fromArray(
															[
																$elm$html$Html$text('App logs')
															]))
													])),
												$author$project$Ui$hint(
												_List_fromArray(
													[
														$elm$html$Html$text('Live output from the app\'s running container, not specific to this deploy.')
													])),
												A2(
												$elm$html$Html$map,
												$author$project$Pages$Deploy$LogsMsg,
												$author$project$Logs$view(l))
											]));
								} else {
									return $author$project$Ui$none;
								}
							}()
							]));
				}
		}
	});
var $author$project$Pages$Health$CheckNow = {$: 2};
var $author$project$Pages$Health$Toggle = function (a) {
	return {$: 3, a: a};
};
var $author$project$Icon$chevronDown = _List_fromArray(
	[
		$author$project$Icon$P('m6 9 6 6 6-6')
	]);
var $author$project$Pages$Health$CopyFix = function (a) {
	return {$: 4, a: a};
};
var $elm$core$List$any = F2(
	function (isOkay, list) {
		any:
		while (true) {
			if (!list.b) {
				return false;
			} else {
				var x = list.a;
				var xs = list.b;
				if (isOkay(x)) {
					return true;
				} else {
					var $temp$isOkay = isOkay,
						$temp$list = xs;
					isOkay = $temp$isOkay;
					list = $temp$list;
					continue any;
				}
			}
		}
	});
var $elm$core$String$dropRight = F2(
	function (n, string) {
		return (n < 1) ? string : A3($elm$core$String$slice, 0, -n, string);
	});
var $author$project$Pages$Health$fixView = function (fix) {
	var commandish = A2(
		$elm$core$List$any,
		function (pre) {
			return A2($elm$core$String$startsWith, pre, fix);
		},
		_List_fromArray(
			['lh ', 'apt', 'ufw ', 'systemctl ', 'timedatectl ', 'docker ', 'reboot']));
	var cmd = function (s) {
		return A2($elm$core$String$endsWith, '.', s) ? A2($elm$core$String$dropRight, 1, s) : s;
	}(
		function () {
			var _v0 = A2($elm$core$String$indexes, ' (', fix);
			if (_v0.b) {
				var i = _v0.a;
				return A2($elm$core$String$left, i, fix);
			} else {
				return fix;
			}
		}());
	return commandish ? A2(
		$elm$html$Html$div,
		_List_fromArray(
			[
				$elm$html$Html$Attributes$class('fix-cmd')
			]),
		_List_fromArray(
			[
				A2(
				$elm$html$Html$code,
				_List_Nil,
				_List_fromArray(
					[
						$elm$html$Html$text(fix)
					])),
				A2(
				$author$project$Ui$copyButton,
				'command',
				$author$project$Pages$Health$CopyFix(cmd))
			])) : A2(
		$elm$html$Html$p,
		_List_fromArray(
			[
				$elm$html$Html$Attributes$class('small fix')
			]),
		_List_fromArray(
			[
				A2(
				$elm$html$Html$strong,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('eyebrow')
					]),
				_List_fromArray(
					[
						$elm$html$Html$text('Fix ')
					])),
				$elm$html$Html$text(fix)
			]));
};
var $author$project$Pages$Health$needsAttention = function (c) {
	return (c.bB === 2) || (c.bB === 1);
};
var $author$project$Pages$Health$checkRow = F3(
	function (model, i, c) {
		var body = A2(
			$elm$html$Html$div,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('check-body')
				]),
			_List_fromArray(
				[
					A2($author$project$Ui$statusIcon, 20, c.bB),
					A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('grow')
						]),
					_List_fromArray(
						[
							A2(
							$elm$html$Html$p,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('check-title')
								]),
							_List_fromArray(
								[
									$elm$html$Html$text(c.eE)
								])),
							A2(
							$elm$html$Html$p,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('check-summary'),
									$elm$html$Html$Attributes$classList(
									_List_fromArray(
										[
											_Utils_Tuple2(
											'muted',
											!$author$project$Pages$Health$needsAttention(c))
										]))
								]),
							_List_fromArray(
								[
									$elm$html$Html$text(c.cM)
								]))
						]))
				]));
		if ($author$project$Pages$Health$needsAttention(c) || (c.bB === 3)) {
			return A2(
				$elm$html$Html$li,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('row check'),
						$elm$html$Html$Attributes$id('check-' + c.S),
						$author$project$Ui$stagger(i)
					]),
				_List_fromArray(
					[
						body,
						A2(
						$author$project$Ui$viewIf,
						(!_Utils_eq(c.dn, $elm$core$Maybe$Nothing)) || (!_Utils_eq(c.dD, $elm$core$Maybe$Nothing)),
						A2(
							$elm$html$Html$div,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('check-more')
								]),
							_List_fromArray(
								[
									function () {
									var _v0 = c.dn;
									if (!_v0.$) {
										var d = _v0.a;
										return A2(
											$elm$html$Html$p,
											_List_fromArray(
												[
													$elm$html$Html$Attributes$class('small muted')
												]),
											_List_fromArray(
												[
													$elm$html$Html$text(d)
												]));
									} else {
										return $author$project$Ui$none;
									}
								}(),
									function () {
									var _v1 = c.dD;
									if (!_v1.$) {
										var f = _v1.a;
										return $author$project$Pages$Health$fixView(f);
									} else {
										return $author$project$Ui$none;
									}
								}()
								])))
					]));
		} else {
			var _v2 = c.dn;
			if (_v2.$ === 1) {
				return A2(
					$elm$html$Html$li,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('row check'),
							$elm$html$Html$Attributes$id('check-' + c.S),
							$author$project$Ui$stagger(i)
						]),
					_List_fromArray(
						[body]));
			} else {
				var d = _v2.a;
				var open = A2($elm$core$Set$member, c.S, model.aw);
				return A2(
					$elm$html$Html$li,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('row check'),
							$elm$html$Html$Attributes$classList(
							_List_fromArray(
								[
									_Utils_Tuple2('open', open)
								])),
							$elm$html$Html$Attributes$id('check-' + c.S),
							$author$project$Ui$stagger(i)
						]),
					_List_fromArray(
						[
							A2(
							$elm$html$Html$button,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('check-toggle'),
									$elm$html$Html$Attributes$type_('button'),
									$elm$html$Html$Events$onClick(
									$author$project$Pages$Health$Toggle(c.S)),
									A2(
									$elm$html$Html$Attributes$attribute,
									'aria-expanded',
									open ? 'true' : 'false')
								]),
							_List_fromArray(
								[
									body,
									A2(
									$elm$html$Html$span,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('chev')
										]),
									_List_fromArray(
										[
											A2($author$project$Icon$viewSized, 16, $author$project$Icon$chevronDown)
										]))
								])),
							A2(
							$author$project$Ui$viewIf,
							open,
							A2(
								$elm$html$Html$p,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('small muted check-more')
									]),
								_List_fromArray(
									[
										$elm$html$Html$text(d)
									])))
						]));
			}
		}
	});
var $author$project$Pages$Health$groupSection = F2(
	function (model, _v0) {
		var name = _v0.a;
		var checks = _v0.b;
		var ok = $elm$core$List$length(
			A2(
				$elm$core$List$filter,
				function (c) {
					return !c.bB;
				},
				checks));
		var bad = $elm$core$List$length(
			A2($elm$core$List$filter, $author$project$Pages$Health$needsAttention, checks));
		return A2(
			$author$project$Ui$section,
			{
				y: $elm$core$Maybe$Just(
					A2(
						$elm$html$Html$span,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class(
								(bad > 0) ? 'small warn-text' : 'small muted')
							]),
						_List_fromArray(
							[
								$elm$html$Html$text(
								(bad > 0) ? ($elm$core$String$fromInt(bad) + ' to fix') : ($elm$core$String$fromInt(ok) + (' of ' + ($elm$core$String$fromInt(
									$elm$core$List$length(checks)) + ' ok'))))
							]))),
				A: true,
				eE: name
			},
			_List_fromArray(
				[
					A2(
					$elm$html$Html$ul,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('rows')
						]),
					A2(
						$elm$core$List$indexedMap,
						$author$project$Pages$Health$checkRow(model),
						checks))
				]));
	});
var $author$project$Pages$Health$groups = function (checks) {
	return A3(
		$elm$core$List$foldl,
		F2(
			function (c, acc) {
				return A2(
					$elm$core$List$any,
					function (_v0) {
						var g = _v0.a;
						return _Utils_eq(g, c.dF);
					},
					acc) ? A2(
					$elm$core$List$map,
					function (_v1) {
						var g = _v1.a;
						var cs = _v1.b;
						return _Utils_eq(g, c.dF) ? _Utils_Tuple2(
							g,
							_Utils_ap(
								cs,
								_List_fromArray(
									[c]))) : _Utils_Tuple2(g, cs);
					},
					acc) : _Utils_ap(
					acc,
					_List_fromArray(
						[
							_Utils_Tuple2(
							c.dF,
							_List_fromArray(
								[c]))
						]));
			}),
		_List_Nil,
		checks);
};
var $author$project$Pages$Health$Arm = function (a) {
	return {$: 5, a: a};
};
var $author$project$Pages$Health$Reboot = {$: 7};
var $author$project$Pages$Health$rebootSection = function (model) {
	var waiting = !_Utils_eq(model.D, $author$project$Pages$Health$Idle);
	var note = function () {
		var _v0 = model.D;
		switch (_v0.$) {
			case 1:
				return 'Asking the server to reboot…';
			case 2:
				var w = _v0.a;
				return w.bA ? 'Rebooting. Waiting for the server to come back…' : 'Shutting down…';
			default:
				return 'Restarts the whole machine, which finishes installing updates. Every app is down for a minute or two and comes back on its own.';
		}
	}();
	return A2(
		$author$project$Ui$section,
		{y: $elm$core$Maybe$Nothing, A: true, eE: 'Reboot'},
		_List_fromArray(
			[
				A2(
				$elm$html$Html$ul,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('rows')
					]),
				_List_fromArray(
					[
						A2(
						$elm$html$Html$li,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('row reboot-row')
							]),
						_List_fromArray(
							[
								A2(
								$elm$html$Html$p,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('grow small'),
										$elm$html$Html$Attributes$classList(
										_List_fromArray(
											[
												_Utils_Tuple2('muted', !waiting)
											]))
									]),
								_List_fromArray(
									[
										$elm$html$Html$text(note)
									])),
								waiting ? A2(
								$elm$html$Html$span,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('spin reboot-spin')
									]),
								_List_fromArray(
									[
										A2($author$project$Icon$viewSized, 18, $author$project$Icon$restart)
									])) : $author$project$Ui$confirm(
								{
									bl: $elm$core$Maybe$Nothing,
									bm: $author$project$Pages$Health$Arm,
									g: model.g,
									bo: 'Tap to reboot',
									v: false,
									bM: 'reboot',
									br: 'outline sm',
									aq: _List_fromArray(
										[
											A2($author$project$Icon$viewSized, 16, $author$project$Icon$restart),
											$elm$html$Html$text('Reboot')
										]),
									bt: $author$project$Pages$Health$Reboot
								})
							]))
					]))
			]));
};
var $author$project$Pages$Health$overall = function (s) {
	return (s.dB > 0) ? 2 : ((s.eS > 0) ? 1 : ((s.eJ > 0) ? 3 : 0));
};
var $author$project$Pages$Health$summaryCard = function (h) {
	var s = h.cM;
	var total = ((s.eb + s.eS) + s.dB) + s.eJ;
	var o = $author$project$Pages$Health$overall(s);
	var tone = function () {
		switch (o) {
			case 0:
				return 'good';
			case 1:
				return 'warn';
			case 2:
				return 'bad';
			default:
				return 'idle';
		}
	}();
	var attention = A2($elm$core$List$filter, $author$project$Pages$Health$needsAttention, h.dd);
	var headline = function () {
		switch (o) {
			case 0:
				return 'All ' + ($elm$core$String$fromInt(total) + ' checks pass');
			case 3:
				return $elm$core$String$fromInt(s.eb) + (' of ' + ($elm$core$String$fromInt(total) + ' checks pass'));
			default:
				return A3(
					$author$project$Format$plural,
					$elm$core$List$length(attention),
					'thing needs',
					'things need') + ' attention';
		}
	}();
	return A2(
		$elm$html$Html$div,
		_List_fromArray(
			[
				$elm$html$Html$Attributes$class('card summary-card ' + tone)
			]),
		_List_fromArray(
			[
				A2(
				$elm$html$Html$div,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('summary-top')
					]),
				_List_fromArray(
					[
						A2($author$project$Ui$statusIcon, 34, o),
						A2(
						$elm$html$Html$div,
						_List_Nil,
						_List_fromArray(
							[
								A2(
								$elm$html$Html$p,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('summary-headline')
									]),
								_List_fromArray(
									[
										$elm$html$Html$text(headline)
									])),
								A2(
								$elm$html$Html$p,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('summary-counts')
									]),
								_List_fromArray(
									[
										A2(
										$elm$html$Html$span,
										_List_fromArray(
											[
												$elm$html$Html$Attributes$class('good-text')
											]),
										_List_fromArray(
											[
												$elm$html$Html$text(
												$elm$core$String$fromInt(s.eb) + ' ok')
											])),
										A2(
										$author$project$Ui$viewIf,
										s.eS > 0,
										A2(
											$elm$html$Html$span,
											_List_fromArray(
												[
													$elm$html$Html$Attributes$class('warn-text')
												]),
											_List_fromArray(
												[
													$elm$html$Html$text(
													A3($author$project$Format$plural, s.eS, 'warning', 'warnings'))
												]))),
										A2(
										$author$project$Ui$viewIf,
										s.dB > 0,
										A2(
											$elm$html$Html$span,
											_List_fromArray(
												[
													$elm$html$Html$Attributes$class('bad-text')
												]),
											_List_fromArray(
												[
													$elm$html$Html$text(
													$elm$core$String$fromInt(s.dB) + ' failing')
												]))),
										A2(
										$author$project$Ui$viewIf,
										s.eJ > 0,
										A2(
											$elm$html$Html$span,
											_List_Nil,
											_List_fromArray(
												[
													$elm$html$Html$text(
													$elm$core$String$fromInt(s.eJ) + ' not checked')
												])))
									]))
							]))
					])),
				A2(
				$author$project$Ui$viewIf,
				!$elm$core$List$isEmpty(attention),
				A2(
					$elm$html$Html$ul,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('jump-list')
						]),
					A2(
						$elm$core$List$map,
						function (c) {
							return A2(
								$elm$html$Html$li,
								_List_Nil,
								_List_fromArray(
									[
										A2(
										$elm$html$Html$a,
										_List_fromArray(
											[
												$elm$html$Html$Attributes$href('#check-' + c.S)
											]),
										_List_fromArray(
											[
												A2($author$project$Ui$statusIcon, 16, c.bB),
												A2(
												$elm$html$Html$span,
												_List_fromArray(
													[
														$elm$html$Html$Attributes$class('ellipsis')
													]),
												_List_fromArray(
													[
														$elm$html$Html$text(c.eE)
													]))
											]))
									]));
						},
						attention)))
			]));
};
var $author$project$Format$uptime = function (secs) {
	var m = (A2($elm$core$Basics$modBy, 3600, secs) / 60) | 0;
	var h = (A2($elm$core$Basics$modBy, 86400, secs) / 3600) | 0;
	var d = (secs / 86400) | 0;
	return (d > 0) ? ('up ' + ($elm$core$String$fromInt(d) + ('d ' + ($elm$core$String$fromInt(h) + 'h')))) : ((h > 0) ? ('up ' + ($elm$core$String$fromInt(h) + ('h ' + ($elm$core$String$fromInt(m) + 'm')))) : ('up ' + ($elm$core$String$fromInt(m) + 'm')));
};
var $author$project$Pages$Health$view = F2(
	function (ctx, model) {
		var meta = function () {
			var _v2 = model.ba;
			if (_v2.$ === 1) {
				var h = _v2.a;
				var _v3 = A2(
					$elm$core$List$filterMap,
					$elm$core$Basics$identity,
					_List_fromArray(
						[
							h.dK,
							h.ef,
							A2($elm$core$Maybe$map, $author$project$Format$uptime, h.eM)
						]));
				if (!_v3.b) {
					return 'Firewall, access, updates, resources and backups.';
				} else {
					var parts = _v3;
					return A2($elm$core$String$join, ' · ', parts);
				}
			} else {
				return 'Firewall, access, updates, resources and backups.';
			}
		}();
		return A2(
			$elm$html$Html$div,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('page')
				]),
			A2(
				$elm$core$List$cons,
				$author$project$Ui$pageHead(
					{
						cY: _List_fromArray(
							[
								A3(
								$author$project$Ui$btn,
								'outline sm',
								{m: false, v: model.ah, _: $author$project$Pages$Health$CheckNow},
								_List_fromArray(
									[
										A2(
										$elm$html$Html$span,
										_List_fromArray(
											[
												$elm$html$Html$Attributes$classList(
												_List_fromArray(
													[
														_Utils_Tuple2('spin', model.ah)
													]))
											]),
										_List_fromArray(
											[
												A2($author$project$Icon$viewSized, 15, $author$project$Icon$restart)
											])),
										$elm$html$Html$text(
										model.ah ? 'Checking…' : 'Check now')
									]))
							]),
						c5: $elm$core$Maybe$Nothing,
						d$: _List_fromArray(
							[
								$elm$html$Html$text(meta)
							]),
						eE: _List_fromArray(
							[
								$elm$html$Html$text('Health')
							])
					}),
				function () {
					var _v0 = model.ba;
					switch (_v0.$) {
						case 0:
							return _List_fromArray(
								[
									$author$project$Ui$skeleton('120px'),
									$author$project$Ui$skeleton('300px')
								]);
						case 2:
							var e = _v0.a;
							return _List_fromArray(
								[
									A3(
									$author$project$Ui$errorNote,
									'server health',
									e,
									$elm$core$Maybe$Just($author$project$Pages$Health$CheckNow))
								]);
						default:
							var h = _v0.a;
							return A2(
								$elm$core$List$cons,
								$author$project$Pages$Health$summaryCard(h),
								_Utils_ap(
									A2(
										$elm$core$List$map,
										$author$project$Pages$Health$groupSection(model),
										$author$project$Pages$Health$groups(h.dd)),
									_List_fromArray(
										[
											$author$project$Pages$Health$rebootSection(model),
											$author$project$Ui$hint(
											_List_fromArray(
												[
													$elm$html$Html$text('Server checks run live. Host checks (firewall, ports, SSH, packages, disk, certificates) come from a read-only report the host refreshes every 15 minutes'),
													function () {
													var _v1 = h.dJ;
													if (!_v1.$) {
														var t = _v1.a;
														return A2(
															$elm$html$Html$span,
															_List_Nil,
															_List_fromArray(
																[
																	$elm$html$Html$text('; last one '),
																	A2($author$project$Ui$time, ctx, t)
																]));
													} else {
														return $author$project$Ui$none;
													}
												}(),
													$elm$html$Html$text('. Same list from a terminal: '),
													A2(
													$elm$html$Html$code,
													_List_Nil,
													_List_fromArray(
														[
															$elm$html$Html$text('lh server-health')
														])),
													$elm$html$Html$text('.')
												]))
										])));
					}
				}()));
	});
var $author$project$Pages$Settings$AddUser = {$: 11};
var $author$project$Pages$Settings$Arm = function (a) {
	return {$: 5, a: a};
};
var $author$project$Pages$Settings$ChangePw = function (a) {
	return {$: 18, a: a};
};
var $author$project$Pages$Settings$CurrentPw = function (a) {
	return {$: 16, a: a};
};
var $author$project$Pages$Settings$DeleteUser = function (a) {
	return {$: 13, a: a};
};
var $author$project$Pages$Settings$NewPassword = function (a) {
	return {$: 10, a: a};
};
var $author$project$Pages$Settings$NewUser = function (a) {
	return {$: 9, a: a};
};
var $author$project$Pages$Settings$NextPw = function (a) {
	return {$: 17, a: a};
};
var $author$project$Pages$Settings$ShowAddUser = function (a) {
	return {$: 8, a: a};
};
var $author$project$Pages$Settings$ShowChangePw = function (a) {
	return {$: 15, a: a};
};
var $author$project$Pages$Settings$initial = function (name) {
	return $elm$core$String$toUpper(
		A2($elm$core$String$left, 1, name));
};
var $elm$html$Html$Attributes$required = $elm$html$Html$Attributes$boolProperty('required');
var $author$project$Pages$Settings$accountsSection = F2(
	function (ctx, model) {
		var _v0 = ctx.ar;
		if (_v0.$ === 1) {
			return $author$project$Ui$none;
		} else {
			var me = _v0.a;
			var myId = A2(
				$elm$core$Maybe$map,
				function ($) {
					return $.S;
				},
				me.eN);
			return A2(
				$author$project$Ui$section,
				{
					y: model.aF ? $elm$core$Maybe$Nothing : $elm$core$Maybe$Just(
						A3(
							$author$project$Ui$btn,
							'ghost sm',
							{
								m: false,
								v: false,
								_: $author$project$Pages$Settings$ShowAddUser(true)
							},
							_List_fromArray(
								[
									A2($author$project$Icon$viewSized, 15, $author$project$Icon$plus),
									$elm$html$Html$text('Add')
								]))),
					A: true,
					eE: 'Accounts'
				},
				_List_fromArray(
					[
						function () {
						var _v1 = model.bj;
						switch (_v1.$) {
							case 0:
								return $author$project$Ui$skeletonRows(2);
							case 2:
								var e = _v1.a;
								return A2(
									$elm$html$Html$div,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('pad')
										]),
									_List_fromArray(
										[
											A3($author$project$Ui$errorNote, 'accounts', e, $elm$core$Maybe$Nothing)
										]));
							default:
								if (!_v1.a.b) {
									return $author$project$Ui$empty('No accounts yet. Add one so nobody needs the admin token to sign in.');
								} else {
									var us = _v1.a;
									return A2(
										$elm$html$Html$ul,
										_List_fromArray(
											[
												$elm$html$Html$Attributes$class('rows')
											]),
										A2(
											$elm$core$List$indexedMap,
											F2(
												function (i, u) {
													var isMe = _Utils_eq(
														$elm$core$Maybe$Just(u.S),
														myId);
													return A2(
														$elm$html$Html$li,
														_List_fromArray(
															[
																$elm$html$Html$Attributes$class('row'),
																$author$project$Ui$stagger(i)
															]),
														_List_fromArray(
															[
																A2(
																$elm$html$Html$span,
																_List_fromArray(
																	[
																		$elm$html$Html$Attributes$class('avatar sm')
																	]),
																_List_fromArray(
																	[
																		$elm$html$Html$text(
																		$author$project$Pages$Settings$initial(u.cQ))
																	])),
																A2(
																$elm$html$Html$div,
																_List_fromArray(
																	[
																		$elm$html$Html$Attributes$class('grow')
																	]),
																_List_fromArray(
																	[
																		A2(
																		$elm$html$Html$div,
																		_List_fromArray(
																			[
																				$elm$html$Html$Attributes$class('row-title')
																			]),
																		_List_fromArray(
																			[
																				A2(
																				$elm$html$Html$strong,
																				_List_fromArray(
																					[
																						$elm$html$Html$Attributes$class('break')
																					]),
																				_List_fromArray(
																					[
																						$elm$html$Html$text(u.cQ)
																					])),
																				A2(
																				$author$project$Ui$viewIf,
																				isMe,
																				A2($author$project$Ui$chip, 'outline', 'you'))
																			])),
																		A2(
																		$elm$html$Html$div,
																		_List_fromArray(
																			[
																				$elm$html$Html$Attributes$class('row-sub')
																			]),
																		_List_fromArray(
																			[
																				function () {
																				var _v2 = u.dS;
																				if (!_v2.$) {
																					var t = _v2.a;
																					return A2(
																						$elm$html$Html$span,
																						_List_Nil,
																						_List_fromArray(
																							[
																								$elm$html$Html$text('signed in '),
																								A2($author$project$Ui$time, ctx, t)
																							]));
																				} else {
																					return $elm$html$Html$text('never signed in');
																				}
																			}()
																			]))
																	])),
																isMe ? A3(
																$author$project$Ui$btn,
																'ghost sm',
																{
																	m: false,
																	v: false,
																	_: $author$project$Pages$Settings$ShowChangePw(!model.aH)
																},
																_List_fromArray(
																	[
																		$elm$html$Html$text('Password')
																	])) : $author$project$Ui$confirm(
																{
																	bl: $elm$core$Maybe$Just('Remove ' + u.cQ),
																	bm: $author$project$Pages$Settings$Arm,
																	g: model.g,
																	bo: 'Remove',
																	v: false,
																	bM: 'user:' + u.S,
																	br: 'icon',
																	aq: _List_fromArray(
																		[
																			$author$project$Icon$view($author$project$Icon$trash)
																		]),
																	bt: $author$project$Pages$Settings$DeleteUser(u)
																})
															]));
												}),
											us));
								}
						}
					}(),
						function () {
						var _v3 = _Utils_Tuple2(model.aH, myId);
						if (_v3.a && (!_v3.b.$)) {
							var id = _v3.b.a;
							return A2(
								$elm$html$Html$form,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('inline-form pad bordered-top'),
										$elm$html$Html$Events$onSubmit(
										$author$project$Pages$Settings$ChangePw(id))
									]),
								_List_fromArray(
									[
										A2(
										$elm$html$Html$input,
										_List_fromArray(
											[
												$elm$html$Html$Attributes$type_('password'),
												$elm$html$Html$Attributes$placeholder('Current password'),
												$elm$html$Html$Attributes$autocomplete(false),
												A2($elm$html$Html$Attributes$attribute, 'autocomplete', 'current-password'),
												$elm$html$Html$Attributes$required(true),
												$elm$html$Html$Attributes$value(model.ai),
												$elm$html$Html$Events$onInput($author$project$Pages$Settings$CurrentPw)
											]),
										_List_Nil),
										A2(
										$elm$html$Html$input,
										_List_fromArray(
											[
												$elm$html$Html$Attributes$type_('password'),
												$elm$html$Html$Attributes$placeholder('New password (10+ characters)'),
												A2($elm$html$Html$Attributes$attribute, 'autocomplete', 'new-password'),
												$elm$html$Html$Attributes$required(true),
												$elm$html$Html$Attributes$value(model.Y),
												$elm$html$Html$Events$onInput($author$project$Pages$Settings$NextPw)
											]),
										_List_Nil),
										A2(
										$elm$html$Html$div,
										_List_fromArray(
											[
												$elm$html$Html$Attributes$class('button-row')
											]),
										_List_fromArray(
											[
												A2(
												$elm$html$Html$button,
												_List_fromArray(
													[
														$elm$html$Html$Attributes$class('btn btn-primary'),
														$elm$html$Html$Attributes$classList(
														_List_fromArray(
															[
																_Utils_Tuple2('busy', model.aV)
															])),
														$elm$html$Html$Attributes$type_('submit'),
														$elm$html$Html$Attributes$disabled(model.aV)
													]),
												_List_fromArray(
													[
														$elm$html$Html$text('Change password')
													])),
												A3(
												$author$project$Ui$btn,
												'ghost',
												{
													m: false,
													v: false,
													_: $author$project$Pages$Settings$ShowChangePw(false)
												},
												_List_fromArray(
													[
														$elm$html$Html$text('Cancel')
													]))
											])),
										$author$project$Ui$hint(
										_List_fromArray(
											[
												$elm$html$Html$text('Your other devices are signed out.')
											]))
									]));
						} else {
							return $author$project$Ui$none;
						}
					}(),
						A2(
						$author$project$Ui$viewIf,
						model.aF,
						A2(
							$elm$html$Html$form,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('inline-form pad bordered-top'),
									$elm$html$Html$Events$onSubmit($author$project$Pages$Settings$AddUser)
								]),
							_List_fromArray(
								[
									A2(
									$elm$html$Html$input,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$type_('text'),
											$elm$html$Html$Attributes$placeholder('Username'),
											$elm$html$Html$Attributes$autocomplete(false),
											$elm$html$Html$Attributes$spellcheck(false),
											A2($elm$html$Html$Attributes$attribute, 'autocapitalize', 'none'),
											$elm$html$Html$Attributes$required(true),
											$elm$html$Html$Attributes$value(model.au),
											$elm$html$Html$Events$onInput($author$project$Pages$Settings$NewUser),
											$elm$html$Html$Attributes$autofocus(true)
										]),
									_List_Nil),
									A2(
									$elm$html$Html$input,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$type_('password'),
											$elm$html$Html$Attributes$placeholder('Password (10+ characters)'),
											A2($elm$html$Html$Attributes$attribute, 'autocomplete', 'new-password'),
											$elm$html$Html$Attributes$required(true),
											$elm$html$Html$Attributes$value(model.X),
											$elm$html$Html$Events$onInput($author$project$Pages$Settings$NewPassword)
										]),
									_List_Nil),
									A2(
									$elm$html$Html$div,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('button-row')
										]),
									_List_fromArray(
										[
											A2(
											$elm$html$Html$button,
											_List_fromArray(
												[
													$elm$html$Html$Attributes$class('btn btn-primary'),
													$elm$html$Html$Attributes$classList(
													_List_fromArray(
														[
															_Utils_Tuple2('busy', model.aX)
														])),
													$elm$html$Html$Attributes$type_('submit'),
													$elm$html$Html$Attributes$disabled(model.aX)
												]),
											_List_fromArray(
												[
													$elm$html$Html$text('Add account')
												])),
											A3(
											$author$project$Ui$btn,
											'ghost',
											{
												m: false,
												v: false,
												_: $author$project$Pages$Settings$ShowAddUser(false)
											},
											_List_fromArray(
												[
													$elm$html$Html$text('Cancel')
												]))
										])),
									$author$project$Ui$hint(
									_List_fromArray(
										[
											$elm$html$Html$text('Everyone with an account can do everything here. Share the password over something private.')
										]))
								]))),
						A2(
						$author$project$Ui$viewIf,
						me.eQ === 'token',
						A2(
							$elm$html$Html$div,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('card-foot')
								]),
							_List_fromArray(
								[
									$author$project$Ui$hint(
									_List_fromArray(
										[
											$elm$html$Html$text('You\'re signed in with the admin token. Sign in with an account to change its password.')
										]))
								])))
					]));
		}
	});
var $author$project$Pages$Settings$GhcrToken = function (a) {
	return {$: 29, a: a};
};
var $author$project$Pages$Settings$RemoveGhcr = {$: 32};
var $author$project$Pages$Settings$SaveGhcr = {$: 30};
var $author$project$Pages$Settings$ghcrSection = function (model) {
	var configured = _Utils_eq(
		A2(
			$elm$core$Maybe$map,
			function ($) {
				return $.dg;
			},
			$author$project$Page$toMaybe(model.aM)),
		$elm$core$Maybe$Just(true));
	return A2(
		$author$project$Ui$section,
		{
			y: configured ? $elm$core$Maybe$Just(
				$author$project$Ui$confirm(
					{
						bl: $elm$core$Maybe$Nothing,
						bm: $author$project$Pages$Settings$Arm,
						g: model.g,
						bo: 'Remove?',
						v: false,
						bM: 'ghcr',
						br: 'ghost sm',
						aq: _List_fromArray(
							[
								$elm$html$Html$text('Remove')
							]),
						bt: $author$project$Pages$Settings$RemoveGhcr
					})) : $elm$core$Maybe$Nothing,
			A: false,
			eE: 'GHCR read token'
		},
		_List_fromArray(
			[
				function () {
				var _v0 = model.aM;
				switch (_v0.$) {
					case 0:
						return $author$project$Ui$skeletonRows(1);
					case 2:
						var e = _v0.a;
						return A3($author$project$Ui$errorNote, 'GHCR configuration', e, $elm$core$Maybe$Nothing);
					default:
						var g = _v0.a;
						return g.dg ? A2(
							$elm$html$Html$p,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('lede')
								]),
							_List_fromArray(
								[
									$elm$html$Html$text('Set: '),
									A2(
									$elm$html$Html$span,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('mono')
										]),
									_List_fromArray(
										[
											$elm$html$Html$text(
											A2($elm$core$Maybe$withDefault, '', g.eF))
										]))
								])) : A2(
							$elm$html$Html$p,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('lede muted')
								]),
							_List_fromArray(
								[
									$elm$html$Html$text('Not set. Only needed to pull private images from ghcr.io.')
								]));
				}
			}(),
				A2(
				$elm$html$Html$form,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('inline-form'),
						$elm$html$Html$Events$onSubmit($author$project$Pages$Settings$SaveGhcr)
					]),
				_List_fromArray(
					[
						A2(
						$elm$html$Html$input,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$type_('password'),
								$elm$html$Html$Attributes$placeholder(
								configured ? 'New token' : 'ghp_… / github_pat_…'),
								$elm$html$Html$Attributes$autocomplete(false),
								$elm$html$Html$Attributes$value(model.R),
								$elm$html$Html$Events$onInput($author$project$Pages$Settings$GhcrToken)
							]),
						_List_Nil),
						A2(
						$elm$html$Html$button,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('btn btn-outline'),
								$elm$html$Html$Attributes$classList(
								_List_fromArray(
									[
										_Utils_Tuple2('busy', model.aU)
									])),
								$elm$html$Html$Attributes$type_('submit'),
								$elm$html$Html$Attributes$disabled(
								model.aU || ($elm$core$String$trim(model.R) === ''))
							]),
						_List_fromArray(
							[
								$elm$html$Html$text(
								configured ? 'Replace' : 'Save')
							]))
					])),
				$author$project$Ui$hint(
				_List_fromArray(
					[
						$elm$html$Html$text('Needs only '),
						A2(
						$elm$html$Html$code,
						_List_Nil,
						_List_fromArray(
							[
								$elm$html$Html$text('read:packages')
							])),
						$elm$html$Html$text('. Stored server-side, never shown again.')
					]))
			]));
};
var $author$project$Pages$Settings$Revoke = function (a) {
	return {$: 21, a: a};
};
var $author$project$Pages$Settings$ToggleMore = {$: 20};
var $author$project$Pages$Settings$CopyText = F2(
	function (a, b) {
		return {$: 7, a: a, b: b};
	});
var $author$project$Pages$Settings$snippet = F3(
	function (label, hintText, val) {
		return A2(
			$elm$html$Html$div,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('snippet')
				]),
			_List_fromArray(
				[
					A2(
					$elm$html$Html$p,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('eyebrow')
						]),
					_List_fromArray(
						[
							$elm$html$Html$text(label)
						])),
					A2(
					$elm$html$Html$button,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('snippet-box'),
							$elm$html$Html$Attributes$type_('button'),
							$elm$html$Html$Events$onClick(
							A2($author$project$Pages$Settings$CopyText, val, label)),
							A2($elm$html$Html$Attributes$attribute, 'title', 'Tap to copy')
						]),
					_List_fromArray(
						[
							A2(
							$elm$html$Html$span,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('mono')
								]),
							_List_fromArray(
								[
									$elm$html$Html$text(val)
								])),
							A2($author$project$Icon$viewSized, 15, $author$project$Icon$copy)
						])),
					function () {
					if (!hintText.$) {
						var h = hintText.a;
						return $author$project$Ui$hint(
							_List_fromArray(
								[
									$elm$html$Html$text(h)
								]));
					} else {
						return $author$project$Ui$none;
					}
				}()
				]));
	});
var $author$project$Pages$Settings$mcpSection = F2(
	function (ctx, model) {
		var url = ctx.bv + '/mcp';
		var mcpJson = A2(
			$elm$json$Json$Encode$encode,
			2,
			$elm$json$Json$Encode$object(
				_List_fromArray(
					[
						_Utils_Tuple2(
						'mcpServers',
						$elm$json$Json$Encode$object(
							_List_fromArray(
								[
									_Utils_Tuple2(
									'litehouse',
									$elm$json$Json$Encode$object(
										_List_fromArray(
											[
												_Utils_Tuple2(
												'type',
												$elm$json$Json$Encode$string('http')),
												_Utils_Tuple2(
												'url',
												$elm$json$Json$Encode$string(url)),
												_Utils_Tuple2(
												'headers',
												$elm$json$Json$Encode$object(
													_List_fromArray(
														[
															_Utils_Tuple2(
															'Authorization',
															$elm$json$Json$Encode$string('Bearer ${LITEHOUSE_TOKEN}'))
														])))
											])))
								])))
					])));
		return A2(
			$author$project$Ui$section,
			{y: $elm$core$Maybe$Nothing, A: true, eE: 'Connect Claude'},
			_List_fromArray(
				[
					A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('pad')
						]),
					_List_fromArray(
						[
							A2(
							$elm$html$Html$p,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('lede muted')
								]),
							_List_fromArray(
								[
									$elm$html$Html$text('Let Claude deploy and manage apps here. The web, desktop and mobile apps sign in with OAuth: you approve once, and can revoke access below.')
								])),
							A3(
							$author$project$Pages$Settings$snippet,
							'Connector URL',
							$elm$core$Maybe$Just('claude.ai → Settings → Connectors → Add custom connector. It then works in the mobile app too.'),
							url)
						])),
					A2(
					$elm$html$Html$button,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('disclosure'),
							$elm$html$Html$Attributes$type_('button'),
							$elm$html$Html$Events$onClick($author$project$Pages$Settings$ToggleMore),
							A2(
							$elm$html$Html$Attributes$attribute,
							'aria-expanded',
							model.as ? 'true' : 'false')
						]),
					_List_fromArray(
						[
							$elm$html$Html$text('Claude Code and other setups'),
							A2(
							$elm$html$Html$span,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('chev'),
									$elm$html$Html$Attributes$classList(
									_List_fromArray(
										[
											_Utils_Tuple2('flip', model.as)
										]))
								]),
							_List_fromArray(
								[
									A2($author$project$Icon$viewSized, 16, $author$project$Icon$chevronDown)
								]))
						])),
					A2(
					$author$project$Ui$viewIf,
					model.as,
					A2(
						$elm$html$Html$div,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('pad disclosed')
							]),
						_List_fromArray(
							[
								A3(
								$author$project$Pages$Settings$snippet,
								'Claude Code (OAuth)',
								$elm$core$Maybe$Just('Then run /mcp in Claude Code and choose litehouse to sign in.'),
								'claude mcp add --transport http litehouse ' + url),
								A3(
								$author$project$Pages$Settings$snippet,
								'Claude Code (admin token)',
								$elm$core$Maybe$Just('Set LITEHOUSE_TOKEN to your admin token first. It\'s never shown on this page.'),
								'claude mcp add --transport http litehouse ' + (url + ' --header \"Authorization: Bearer $LITEHOUSE_TOKEN\"')),
								A3(
								$author$project$Pages$Settings$snippet,
								'.mcp.json (cloud sessions)',
								$elm$core$Maybe$Just('Commit this to a repo and add LITEHOUSE_TOKEN as a secret in the cloud environment.'),
								mcpJson),
								A3(
								$author$project$Pages$Settings$snippet,
								'Local stdio',
								$elm$core$Maybe$Just('Uses the token from lh connect.'),
								'claude mcp add litehouse -- lh mcp serve')
							]))),
					A2(
					$elm$html$Html$div,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('bordered-top')
						]),
					_List_fromArray(
						[
							A2(
							$elm$html$Html$p,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('eyebrow pad-label')
								]),
							_List_fromArray(
								[
									$elm$html$Html$text('Connected clients')
								])),
							function () {
							var _v0 = model.bd;
							switch (_v0.$) {
								case 0:
									return $author$project$Ui$skeletonRows(1);
								case 2:
									var e = _v0.a;
									return A2(
										$elm$html$Html$div,
										_List_fromArray(
											[
												$elm$html$Html$Attributes$class('pad')
											]),
										_List_fromArray(
											[
												A3($author$project$Ui$errorNote, 'MCP connections', e, $elm$core$Maybe$Nothing)
											]));
								default:
									if (!_v0.a.b) {
										return $author$project$Ui$empty('None yet.');
									} else {
										var cs = _v0.a;
										return A2(
											$elm$html$Html$ul,
											_List_fromArray(
												[
													$elm$html$Html$Attributes$class('rows')
												]),
											A2(
												$elm$core$List$indexedMap,
												F2(
													function (i, c) {
														return A2(
															$elm$html$Html$li,
															_List_fromArray(
																[
																	$elm$html$Html$Attributes$class('row'),
																	$author$project$Ui$stagger(i)
																]),
															_List_fromArray(
																[
																	A2(
																	$elm$html$Html$div,
																	_List_fromArray(
																		[
																			$elm$html$Html$Attributes$class('grow')
																		]),
																	_List_fromArray(
																		[
																			A2(
																			$elm$html$Html$strong,
																			_List_Nil,
																			_List_fromArray(
																				[
																					$elm$html$Html$text(c.df)
																				])),
																			A2(
																			$elm$html$Html$div,
																			_List_fromArray(
																				[
																					$elm$html$Html$Attributes$class('row-sub')
																				]),
																			_List_fromArray(
																				[
																					$elm$html$Html$text(
																					c.ek ? 'read-only · last used ' : 'full access · last used '),
																					function () {
																					var _v1 = c.dV;
																					if (!_v1.$) {
																						var t = _v1.a;
																						return A2($author$project$Ui$time, ctx, t);
																					} else {
																						return $elm$html$Html$text('never');
																					}
																				}(),
																					function () {
																					var _v2 = c.c1;
																					if (!_v2.$) {
																						var who = _v2.a;
																						return $elm$html$Html$text(' · approved by ' + who);
																					} else {
																						return $author$project$Ui$none;
																					}
																				}()
																				]))
																		])),
																	$author$project$Ui$confirm(
																	{
																		bl: $elm$core$Maybe$Nothing,
																		bm: $author$project$Pages$Settings$Arm,
																		g: model.g,
																		bo: 'Revoke?',
																		v: false,
																		bM: 'mcp:' + c.S,
																		br: 'ghost sm',
																		aq: _List_fromArray(
																			[
																				$elm$html$Html$text('Revoke')
																			]),
																		bt: $author$project$Pages$Settings$Revoke(c.S)
																	})
																]));
													}),
												cs));
									}
							}
						}()
						]))
				]));
	});
var $author$project$Pages$Settings$AccessKey = 0;
var $author$project$Pages$Settings$Bucket = 2;
var $author$project$Pages$Settings$EditS3 = function (a) {
	return {$: 23, a: a};
};
var $author$project$Pages$Settings$Endpoint = 4;
var $author$project$Pages$Settings$Prefix = 5;
var $author$project$Pages$Settings$Region = 3;
var $author$project$Pages$Settings$RemoveS3 = {$: 27};
var $author$project$Pages$Settings$S3Input = F2(
	function (a, b) {
		return {$: 24, a: a, b: b};
	});
var $author$project$Pages$Settings$SaveS3 = {$: 25};
var $author$project$Pages$Settings$Secret = 1;
var $author$project$Pages$Settings$s3Section = function (model) {
	var field = F6(
		function (name, f, val, type__, req, ph) {
			return A2(
				$elm$html$Html$label,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('field')
					]),
				_List_fromArray(
					[
						A2(
						$elm$html$Html$span,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('field-label')
							]),
						_List_fromArray(
							[
								$elm$html$Html$text(name)
							])),
						A2(
						$elm$html$Html$input,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$type_(type__),
								$elm$html$Html$Attributes$required(req),
								$elm$html$Html$Attributes$autocomplete(false),
								$elm$html$Html$Attributes$spellcheck(false),
								A2($elm$html$Html$Attributes$attribute, 'autocapitalize', 'none'),
								$elm$html$Html$Attributes$placeholder(ph),
								$elm$html$Html$Attributes$value(val),
								$elm$html$Html$Events$onInput(
								$author$project$Pages$Settings$S3Input(f))
							]),
						_List_Nil)
					]));
		});
	var configured = function () {
		var _v2 = model.aT;
		if ((_v2.$ === 1) && (!_v2.a.$)) {
			return true;
		} else {
			return false;
		}
	}();
	return A2(
		$author$project$Ui$section,
		{
			y: $elm$core$Maybe$Just(
				A3(
					$author$project$Ui$btn,
					'ghost sm',
					{
						m: false,
						v: false,
						_: $author$project$Pages$Settings$EditS3(!model.L)
					},
					_List_fromArray(
						[
							$elm$html$Html$text(
							model.L ? 'Cancel' : (configured ? 'Replace' : 'Configure'))
						]))),
			A: false,
			eE: 'S3 backups'
		},
		_List_fromArray(
			[
				function () {
				var _v0 = model.aT;
				switch (_v0.$) {
					case 0:
						return $author$project$Ui$skeletonRows(2);
					case 2:
						var e = _v0.a;
						return A3($author$project$Ui$errorNote, 'S3 configuration', e, $elm$core$Maybe$Nothing);
					default:
						if (_v0.a.$ === 1) {
							var _v1 = _v0.a;
							return A2(
								$author$project$Ui$viewIf,
								!model.L,
								A2(
									$elm$html$Html$p,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('lede muted')
										]),
									_List_fromArray(
										[
											$elm$html$Html$text('Not configured, so daily backups aren\'t running. '),
											A2(
											$elm$html$Html$code,
											_List_Nil,
											_List_fromArray(
												[
													$elm$html$Html$text('lh config s3 set')
												])),
											$elm$html$Html$text(' does the same from the CLI.')
										])));
						} else {
							var c = _v0.a.a;
							return A2(
								$author$project$Ui$viewIf,
								!model.L,
								A2(
									$elm$html$Html$div,
									_List_Nil,
									_List_fromArray(
										[
											$author$project$Ui$facts(
											A2(
												$elm$core$List$filterMap,
												$elm$core$Basics$identity,
												_List_fromArray(
													[
														$elm$core$Maybe$Just(
														A2(
															$author$project$Ui$fact,
															'Bucket',
															_List_fromArray(
																[
																	$elm$html$Html$text(c.bG),
																	A2(
																	$elm$html$Html$span,
																	_List_fromArray(
																		[
																			$elm$html$Html$Attributes$class('muted')
																		]),
																	_List_fromArray(
																		[
																			$elm$html$Html$text(' (' + (c.bT + ')'))
																		]))
																]))),
														$elm$core$Maybe$Just(
														A2(
															$author$project$Ui$fact,
															'Access key',
															_List_fromArray(
																[
																	A2(
																	$elm$html$Html$span,
																	_List_fromArray(
																		[
																			$elm$html$Html$Attributes$class('mono')
																		]),
																	_List_fromArray(
																		[
																			$elm$html$Html$text(c.bF)
																		]))
																]))),
														A2(
														$elm$core$Maybe$map,
														function (e) {
															return A2(
																$author$project$Ui$fact,
																'Endpoint',
																_List_fromArray(
																	[
																		A2(
																		$elm$html$Html$span,
																		_List_fromArray(
																			[
																				$elm$html$Html$Attributes$class('break')
																			]),
																		_List_fromArray(
																			[
																				$elm$html$Html$text(e)
																			]))
																	]));
														},
														c.bJ),
														A2(
														$elm$core$Maybe$map,
														function (p_) {
															return A2(
																$author$project$Ui$fact,
																'Prefix',
																_List_fromArray(
																	[
																		$elm$html$Html$text(p_)
																	]));
														},
														c.bQ)
													]))),
											A2(
											$elm$html$Html$div,
											_List_fromArray(
												[
													$elm$html$Html$Attributes$class('button-row top-gap')
												]),
											_List_fromArray(
												[
													$author$project$Ui$confirm(
													{
														bl: $elm$core$Maybe$Nothing,
														bm: $author$project$Pages$Settings$Arm,
														g: model.g,
														bo: 'Remove S3 config?',
														v: false,
														bM: 's3',
														br: 'ghost sm danger-text',
														aq: _List_fromArray(
															[
																$elm$html$Html$text('Remove')
															]),
														bt: $author$project$Pages$Settings$RemoveS3
													})
												]))
										])));
						}
				}
			}(),
				A2(
				$author$project$Ui$viewIf,
				model.L,
				A2(
					$elm$html$Html$form,
					_List_fromArray(
						[
							$elm$html$Html$Attributes$class('form-grid'),
							$elm$html$Html$Events$onSubmit($author$project$Pages$Settings$SaveS3)
						]),
					_List_fromArray(
						[
							A6(field, 'Access key id', 0, model.t.bF, 'text', true, ''),
							A6(field, 'Secret access key', 1, model.t.cD, 'password', true, ''),
							A6(field, 'Bucket', 2, model.t.bG, 'text', true, ''),
							A6(field, 'Region', 3, model.t.bT, 'text', true, 'us-east-1'),
							A6(field, 'Endpoint (optional)', 4, model.t.bJ, 'text', false, 'https://… for S3-compatible stores'),
							A6(field, 'Path prefix (optional)', 5, model.t.bQ, 'text', false, ''),
							A2(
							$elm$html$Html$div,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('span-all')
								]),
							_List_fromArray(
								[
									A2(
									$elm$html$Html$button,
									_List_fromArray(
										[
											$elm$html$Html$Attributes$class('btn btn-primary'),
											$elm$html$Html$Attributes$classList(
											_List_fromArray(
												[
													_Utils_Tuple2('busy', model.aW)
												])),
											$elm$html$Html$Attributes$type_('submit'),
											$elm$html$Html$Attributes$disabled(model.aW)
										]),
									_List_fromArray(
										[
											$elm$html$Html$text('Save configuration')
										])),
									$author$project$Ui$hint(
									_List_fromArray(
										[
											$elm$html$Html$text('Saving replaces the whole configuration. The secret key is write-only and never read back.')
										]))
								]))
						])))
			]));
};
var $author$project$Pages$Settings$serverSection = function (model) {
	return A2(
		$author$project$Ui$section,
		{y: $elm$core$Maybe$Nothing, A: false, eE: 'Server'},
		_List_fromArray(
			[
				function () {
				var _v0 = model.bb;
				switch (_v0.$) {
					case 0:
						return $author$project$Ui$skeletonRows(3);
					case 2:
						var e = _v0.a;
						return A3($author$project$Ui$errorNote, 'server info', e, $elm$core$Maybe$Nothing);
					default:
						var i = _v0.a;
						return $author$project$Ui$facts(
							A2(
								$elm$core$List$filterMap,
								$elm$core$Basics$identity,
								_List_fromArray(
									[
										$elm$core$Maybe$Just(
										A2(
											$author$project$Ui$fact,
											'Version',
											_List_fromArray(
												[
													$elm$html$Html$text('v' + i.eP),
													A2(
													$author$project$Ui$viewIf,
													i.dY,
													A2(
														$elm$html$Html$span,
														_List_fromArray(
															[
																$elm$html$Html$Attributes$class('muted')
															]),
														_List_fromArray(
															[
																$elm$html$Html$text(' · local dev')
															])))
												]))),
										$elm$core$Maybe$Just(
										A2(
											$author$project$Ui$fact,
											'Domain',
											_List_fromArray(
												[
													function () {
													var _v1 = i.ds;
													if (!_v1.$) {
														var d = _v1.a;
														return A2(
															$elm$html$Html$span,
															_List_fromArray(
																[
																	$elm$html$Html$Attributes$class('break')
																]),
															_List_fromArray(
																[
																	$elm$html$Html$text('*.' + d)
																]));
													} else {
														return A2(
															$elm$html$Html$span,
															_List_fromArray(
																[
																	$elm$html$Html$Attributes$class('muted')
																]),
															_List_fromArray(
																[
																	$elm$html$Html$text('not configured')
																]));
													}
												}()
												]))),
										A2(
										$elm$core$Maybe$map,
										function (h) {
											return A2(
												$author$project$Ui$fact,
												'Admin host',
												_List_fromArray(
													[
														A2(
														$elm$html$Html$span,
														_List_fromArray(
															[
																$elm$html$Html$Attributes$class('break')
															]),
														_List_fromArray(
															[
																$elm$html$Html$text(h)
															]))
													]));
										},
										i.c_),
										$elm$core$Maybe$Just(
										A2(
											$author$project$Ui$fact,
											'Docker',
											_List_fromArray(
												[
													$elm$html$Html$text(
													A2($elm$core$Maybe$withDefault, 'unknown', i.dr)),
													function () {
													var _v2 = i.eg;
													if (!_v2.$) {
														var p = _v2.a;
														return A2(
															$elm$html$Html$span,
															_List_fromArray(
																[
																	$elm$html$Html$Attributes$class('muted')
																]),
															_List_fromArray(
																[
																	$elm$html$Html$text(' · ' + p)
																]));
													} else {
														return $author$project$Ui$none;
													}
												}()
												]))),
										$elm$core$Maybe$Just(
										A2(
											$author$project$Ui$fact,
											'Apps',
											_List_fromArray(
												[
													$elm$html$Html$text(
													$elm$core$String$fromInt(i.c2) + (' running of ' + $elm$core$String$fromInt(i.c3)))
												])))
									])));
				}
			}()
			]));
};
var $author$project$Pages$Settings$view = F2(
	function (ctx, model) {
		return A2(
			$elm$html$Html$div,
			_List_fromArray(
				[
					$elm$html$Html$Attributes$class('page')
				]),
			_List_fromArray(
				[
					$author$project$Ui$pageHead(
					{
						cY: _List_Nil,
						c5: $elm$core$Maybe$Nothing,
						d$: _List_Nil,
						eE: _List_fromArray(
							[
								$elm$html$Html$text('Settings')
							])
					}),
					$author$project$Pages$Settings$serverSection(model),
					A2($author$project$Pages$Settings$accountsSection, ctx, model),
					A2($author$project$Pages$Settings$mcpSection, ctx, model),
					$author$project$Pages$Settings$s3Section(model),
					$author$project$Pages$Settings$ghcrSection(model),
					A2(
					$author$project$Ui$section,
					{y: $elm$core$Maybe$Nothing, A: false, eE: 'Maintenance'},
					_List_fromArray(
						[
							A2(
							$elm$html$Html$p,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('lede muted')
								]),
							_List_fromArray(
								[
									$elm$html$Html$text('Every running app is restarted once a night at 3am US Eastern. Opt one out with '),
									A2(
									$elm$html$Html$code,
									_List_Nil,
									_List_fromArray(
										[
											$elm$html$Html$text('lh env <app> LITEHOUSE_SKIP_NIGHTLY_RESTART true')
										])),
									$elm$html$Html$text('.')
								])),
							A2(
							$elm$html$Html$p,
							_List_fromArray(
								[
									$elm$html$Html$Attributes$class('lede muted')
								]),
							_List_fromArray(
								[
									$elm$html$Html$text('Disaster recovery stays a CLI operation on purpose: '),
									A2(
									$elm$html$Html$code,
									_List_Nil,
									_List_fromArray(
										[
											$elm$html$Html$text('lh restore --yes')
										])),
									$elm$html$Html$text(' rebuilds every app from GHCR + S3 and isn\'t something to trigger from a browser by accident.')
								]))
						]))
				]));
	});
var $author$project$Main$view = function (model) {
	var ctx = $author$project$Main$ctxOf(model);
	var at = $author$project$Main$navIndex(model.ac);
	return {
		c8: _List_fromArray(
			[
				A2(
				$elm$html$Html$div,
				_List_fromArray(
					[
						$elm$html$Html$Attributes$class('shell')
					]),
				_List_fromArray(
					[
						A2(
						$elm$html$Html$header,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('topbar')
							]),
						_List_fromArray(
							[
								A2(
								$elm$html$Html$div,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('topbar-inner')
									]),
								_List_fromArray(
									[
										A2(
										$elm$html$Html$a,
										_List_fromArray(
											[
												$elm$html$Html$Attributes$class('brand'),
												$elm$html$Html$Attributes$href('/'),
												A2($elm$html$Html$Attributes$attribute, 'aria-label', 'litehouse home')
											]),
										_List_fromArray(
											[
												$author$project$Beacon$mark,
												A2(
												$elm$html$Html$span,
												_List_Nil,
												_List_fromArray(
													[
														$elm$html$Html$text('litehouse')
													]))
											])),
										A2(
										$elm$html$Html$nav,
										_List_fromArray(
											[
												$elm$html$Html$Attributes$class('topnav seg'),
												A2($elm$html$Html$Attributes$attribute, 'aria-label', 'Main'),
												$author$project$Ui$vars(
												_List_fromArray(
													[
														_Utils_Tuple2('--n', '4'),
														_Utils_Tuple2(
														'--at',
														$elm$core$String$fromInt(at))
													]))
											]),
										A2(
											$elm$core$List$cons,
											A2(
												$elm$html$Html$span,
												_List_fromArray(
													[
														$elm$html$Html$Attributes$class('seg-thumb'),
														A2($elm$html$Html$Attributes$attribute, 'aria-hidden', 'true')
													]),
												_List_Nil),
											A2(
												$elm$core$List$map,
												function (item) {
													return A2(
														$elm$html$Html$a,
														_List_fromArray(
															[
																$elm$html$Html$Attributes$href(item.ao),
																$elm$html$Html$Attributes$classList(
																_List_fromArray(
																	[
																		_Utils_Tuple2(
																		'on',
																		_Utils_eq(item.ap, at))
																	]))
															]),
														_List_fromArray(
															[
																$elm$html$Html$text(item.aq)
															]));
												},
												$author$project$Main$navItems))),
										A2(
										$elm$html$Html$div,
										_List_fromArray(
											[
												$elm$html$Html$Attributes$class('top-actions')
											]),
										_List_fromArray(
											[
												A3(
												$author$project$Ui$iconBtn,
												(model.N === 'dark') ? 'Light theme' : 'Dark theme',
												$author$project$Main$ToggleTheme,
												(model.N === 'dark') ? $author$project$Icon$sun : $author$project$Icon$moon),
												$author$project$Main$accountMenu(model)
											]))
									]))
							])),
						A2(
						$elm$html$Html$main_,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('main')
							]),
						_List_fromArray(
							[
								function () {
								var _v0 = model.l;
								switch (_v0.$) {
									case 0:
										var m = _v0.a;
										return A2(
											$elm$html$Html$map,
											$author$project$Main$DashboardMsg,
											A2($author$project$Pages$Dashboard$view, ctx, m));
									case 1:
										var m = _v0.a;
										return A2(
											$elm$html$Html$map,
											$author$project$Main$AppMsg,
											A2($author$project$Pages$App$view, ctx, m));
									case 2:
										var m = _v0.a;
										return A2(
											$elm$html$Html$map,
											$author$project$Main$DeployMsg,
											A2($author$project$Pages$Deploy$view, ctx, m));
									case 3:
										var m = _v0.a;
										return A2(
											$elm$html$Html$map,
											$author$project$Main$BackupsMsg,
											A2($author$project$Pages$Backups$view, ctx, m));
									case 4:
										var m = _v0.a;
										return A2(
											$elm$html$Html$map,
											$author$project$Main$HealthMsg,
											A2($author$project$Pages$Health$view, ctx, m));
									case 5:
										var m = _v0.a;
										return A2(
											$elm$html$Html$map,
											$author$project$Main$SettingsMsg,
											A2($author$project$Pages$Settings$view, ctx, m));
									default:
										return A2(
											$elm$html$Html$div,
											_List_fromArray(
												[
													$elm$html$Html$Attributes$class('page')
												]),
											_List_fromArray(
												[
													$author$project$Ui$pageHead(
													{
														cY: _List_Nil,
														c5: $elm$core$Maybe$Just(
															_Utils_Tuple2('/', 'Apps')),
														d$: _List_fromArray(
															[
																$elm$html$Html$text('That page doesn\'t exist.')
															]),
														eE: _List_fromArray(
															[
																$elm$html$Html$text('Not found')
															])
													})
												]));
								}
							}()
							])),
						A2(
						$elm$html$Html$nav,
						_List_fromArray(
							[
								$elm$html$Html$Attributes$class('tabbar'),
								A2($elm$html$Html$Attributes$attribute, 'aria-label', 'Main'),
								$author$project$Ui$vars(
								_List_fromArray(
									[
										_Utils_Tuple2(
										'--at',
										$elm$core$String$fromInt(at))
									]))
							]),
						A2(
							$elm$core$List$cons,
							A2(
								$elm$html$Html$span,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('tabbar-thumb'),
										A2($elm$html$Html$Attributes$attribute, 'aria-hidden', 'true')
									]),
								_List_Nil),
							A2(
								$elm$core$List$map,
								function (item) {
									return A2(
										$elm$html$Html$a,
										_List_fromArray(
											[
												$elm$html$Html$Attributes$href(item.ao),
												$elm$html$Html$Attributes$class('tab'),
												$elm$html$Html$Attributes$classList(
												_List_fromArray(
													[
														_Utils_Tuple2(
														'on',
														_Utils_eq(item.ap, at))
													]))
											]),
										_List_fromArray(
											[
												A2($author$project$Icon$viewSized, 22, item.aO),
												A2(
												$elm$html$Html$span,
												_List_Nil,
												_List_fromArray(
													[
														$elm$html$Html$text(item.aq)
													]))
											]));
								},
								$author$project$Main$navItems))),
						function () {
						var _v1 = model.aZ;
						if (!_v1.$) {
							var t = _v1.a;
							return A2(
								$elm$html$Html$button,
								_List_fromArray(
									[
										$elm$html$Html$Attributes$class('toast'),
										$elm$html$Html$Attributes$classList(
										_List_fromArray(
											[
												_Utils_Tuple2('bad', t.cP === 1)
											])),
										$elm$html$Html$Attributes$type_('button'),
										$elm$html$Html$Events$onClick(
										$author$project$Main$DismissToast(t.S)),
										A2($elm$html$Html$Attributes$attribute, 'role', 'status'),
										$elm$html$Html$Attributes$id(
										'toast-' + $elm$core$String$fromInt(t.S))
									]),
								_List_fromArray(
									[
										A2(
										$author$project$Icon$viewSized,
										18,
										(t.cP === 1) ? $author$project$Icon$xCircle : $author$project$Icon$checkCircle),
										A2(
										$elm$html$Html$div,
										_List_Nil,
										_List_fromArray(
											[
												A2(
												$elm$html$Html$strong,
												_List_Nil,
												_List_fromArray(
													[
														$elm$html$Html$text(t.eE)
													])),
												function () {
												var _v2 = t.dn;
												if (!_v2.$) {
													var d = _v2.a;
													return A2(
														$elm$html$Html$p,
														_List_Nil,
														_List_fromArray(
															[
																$elm$html$Html$text(d)
															]));
												} else {
													return $author$project$Ui$none;
												}
											}()
											]))
									]));
						} else {
							return $author$project$Ui$none;
						}
					}()
					]))
			]),
		eE: $author$project$Main$pageTitle(model)
	};
};
var $author$project$Main$main = $elm$browser$Browser$application(
	{dM: $author$project$Main$init, ec: $author$project$Main$UrlChanged, ed: $author$project$Main$LinkClicked, ey: $author$project$Main$subscriptions, eK: $author$project$Main$update, eR: $author$project$Main$view});
_Platform_export({'Main':{'init':$author$project$Main$main(
	A2(
		$elm$json$Json$Decode$andThen,
		function (theme) {
			return A2(
				$elm$json$Json$Decode$andThen,
				function (now) {
					return $elm$json$Json$Decode$succeed(
						{Z: now, N: theme});
				},
				A2($elm$json$Json$Decode$field, 'now', $elm$json$Json$Decode$int));
		},
		A2($elm$json$Json$Decode$field, 'theme', $elm$json$Json$Decode$string)))(0)}});}(this));