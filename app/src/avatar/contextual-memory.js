/* Robottino — Memoria locale contestuale.
 * Interazione -> filtro -> validatore -> memoria locale -> comportamento.
 * Distinta dalle emozioni simulate: conserva solo informazioni selezionate
 * e autorizzate. OFF al primo avvio. Nessuna trascrizione integrale, audio,
 * immagine, dato sensibile o sorveglianza. Gemini riceve al massimo tre
 * testi brevi selezionati e rilevanti per il turno corrente; i candidati
 * restano solo in sessione finché Betty non li conferma.
 *
 * Export cifrato: i nuovi export usano Argon2id (hash-wasm WASM) +
 * AES-GCM-256. PBKDF2-SHA256 resta solo per leggere i vecchi export @1:
 * nessun nuovo export PBKDF2 e nessun fallback silenzioso se Argon2id
 * non è disponibile.
 */
/* Libreria Argon2id incorporata: hash-wasm 4.13.0, dist/argon2.umd.min.js
 * (30.094 byte, SHA-256 acfe11b015852f593aaddc51116f71dc7850e4551e6b34d42c1f88cf39635f03;
 * tarball npm verificato con integrity sha512 pubblicata dal registro).
 * Licenza MIT, Copyright (c) 2020 Dani Biró — testo completo nel pacchetto
 * (LICENSE-hash-wasm.txt). Implementazioni C incorporate: Argon2 basata
 * sull'implementazione Go golang.org/x/crypto/argon2 (BSD-3-Clause),
 * BLAKE2b di Samuel Neves (CC0 / OpenSSL / Apache-2.0 a scelta).
 * Il WASM è incorporato in base64 nel bundle UMD: nessuna richiesta di rete.
 * La funzione contenitore permette di riusare lo stesso codice nel Web
 * Worker tramite Function.prototype.toString, senza duplicare la libreria.
 */
function __robottinoArgon2UMD() {
/*!
 * hash-wasm (https://www.npmjs.com/package/hash-wasm)
 * (c) Dani Biro
 * @license MIT
 */

!function(A,I){"object"==typeof exports&&"undefined"!=typeof module?I(exports):"function"==typeof define&&define.amd?define(["exports"],I):I((A="undefined"!=typeof globalThis?globalThis:A||self).hashwasm=A.hashwasm||{})}(this,function(A){"use strict";function I(A,I,i,g){return new(i||(i=Promise))(function(C,B){function Q(A){try{h(g.next(A))}catch(A){B(A)}}function E(A){try{h(g.throw(A))}catch(A){B(A)}}function h(A){var I;A.done?C(A.value):(I=A.value,I instanceof i?I:new i(function(A){A(I)})).then(Q,E)}h((g=g.apply(A,I||[])).next())})}"function"==typeof SuppressedError&&SuppressedError;var i,g={name:"argon2",data:"AGFzbQEAAAABKQVgAX8Bf2AAAX9gEH9/f39/f39/f39/f39/f38AYAR/f39/AGACf38AAwYFAAECAwQFBgEBAoCAAgYIAX8BQYCABAsHUwUGbWVtb3J5AgAPX19zdGFja19wb2ludGVyAwASSGFzaF9TZXRNZW1vcnlTaXplAAAOSGFzaF9HZXRCdWZmZXIAAQ5IYXNoX0NhbGN1bGF0ZQAECsc2BV0DAX8BfgF/QQAhAQJAIABBACkDiIAEIgKnIgNGDQBBACEBAkAgACADayIAQRB2IABB//8DcUEAR2oiAEAAQX9HDQBB/wHADwtBACACIABBEHStfDcDiIAECyABwAt0AwJ/AX4BfwJAQQAoAoCABCIADQBBAD8AQRB0IgE2AoCABAJAQQApA4iABCICpyIDQYCAIEYNAEEAIQBBgIAgIANrIgNBEHYgA0H//wNxQQBHaiIDQABBf0YNAUEAIAIgA0EQdK18NwOIgAQLIAEhAAsgAAvcDgECfiAAIAQpAwAiECAAKQMAIhF8IBFCAYZC/v///x+DIBBC/////w+DfnwiEDcDACAMIBAgDCkDAIVCIIkiEDcDACAIIBAgCCkDACIRfCARQgGGQv7///8fgyAQQv////8Pg358IhA3AwAgBCAQIAQpAwCFQiiJIhA3AwAgACAQIAApAwAiEXwgEEL/////D4MgEUIBhkL+////H4N+fCIQNwMAIAwgECAMKQMAhUIwiSIQNwMAIAggECAIKQMAIhF8IBBC/////w+DIBFCAYZC/v///x+DfnwiEDcDACAEIBAgBCkDAIVCAYk3AwAgASAFKQMAIhAgASkDACIRfCARQgGGQv7///8fgyAQQv////8Pg358IhA3AwAgDSAQIA0pAwCFQiCJIhA3AwAgCSAQIAkpAwAiEXwgEUIBhkL+////H4MgEEL/////D4N+fCIQNwMAIAUgECAFKQMAhUIoiSIQNwMAIAEgECABKQMAIhF8IBBC/////w+DIBFCAYZC/v///x+DfnwiEDcDACANIBAgDSkDAIVCMIkiEDcDACAJIBAgCSkDACIRfCAQQv////8PgyARQgGGQv7///8fg358IhA3AwAgBSAQIAUpAwCFQgGJNwMAIAIgBikDACIQIAIpAwAiEXwgEUIBhkL+////H4MgEEL/////D4N+fCIQNwMAIA4gECAOKQMAhUIgiSIQNwMAIAogECAKKQMAIhF8IBFCAYZC/v///x+DIBBC/////w+DfnwiEDcDACAGIBAgBikDAIVCKIkiEDcDACACIBAgAikDACIRfCAQQv////8PgyARQgGGQv7///8fg358IhA3AwAgDiAQIA4pAwCFQjCJIhA3AwAgCiAQIAopAwAiEXwgEEL/////D4MgEUIBhkL+////H4N+fCIQNwMAIAYgECAGKQMAhUIBiTcDACADIAcpAwAiECADKQMAIhF8IBFCAYZC/v///x+DIBBC/////w+DfnwiEDcDACAPIBAgDykDAIVCIIkiEDcDACALIBAgCykDACIRfCARQgGGQv7///8fgyAQQv////8Pg358IhA3AwAgByAQIAcpAwCFQiiJIhA3AwAgAyAQIAMpAwAiEXwgEEL/////D4MgEUIBhkL+////H4N+fCIQNwMAIA8gECAPKQMAhUIwiSIQNwMAIAsgECALKQMAIhF8IBBC/////w+DIBFCAYZC/v///x+DfnwiEDcDACAHIBAgBykDAIVCAYk3AwAgACAFKQMAIhAgACkDACIRfCARQgGGQv7///8fgyAQQv////8Pg358IhA3AwAgDyAQIA8pAwCFQiCJIhA3AwAgCiAQIAopAwAiEXwgEUIBhkL+////H4MgEEL/////D4N+fCIQNwMAIAUgECAFKQMAhUIoiSIQNwMAIAAgECAAKQMAIhF8IBBC/////w+DIBFCAYZC/v///x+DfnwiEDcDACAPIBAgDykDAIVCMIkiEDcDACAKIBAgCikDACIRfCAQQv////8PgyARQgGGQv7///8fg358IhA3AwAgBSAQIAUpAwCFQgGJNwMAIAEgBikDACIQIAEpAwAiEXwgEUIBhkL+////H4MgEEL/////D4N+fCIQNwMAIAwgECAMKQMAhUIgiSIQNwMAIAsgECALKQMAIhF8IBFCAYZC/v///x+DIBBC/////w+DfnwiEDcDACAGIBAgBikDAIVCKIkiEDcDACABIBAgASkDACIRfCAQQv////8PgyARQgGGQv7///8fg358IhA3AwAgDCAQIAwpAwCFQjCJIhA3AwAgCyAQIAspAwAiEXwgEEL/////D4MgEUIBhkL+////H4N+fCIQNwMAIAYgECAGKQMAhUIBiTcDACACIAcpAwAiECACKQMAIhF8IBFCAYZC/v///x+DIBBC/////w+DfnwiEDcDACANIBAgDSkDAIVCIIkiEDcDACAIIBAgCCkDACIRfCARQgGGQv7///8fgyAQQv////8Pg358IhA3AwAgByAQIAcpAwCFQiiJIhA3AwAgAiAQIAIpAwAiEXwgEEL/////D4MgEUIBhkL+////H4N+fCIQNwMAIA0gECANKQMAhUIwiSIQNwMAIAggECAIKQMAIhF8IBBC/////w+DIBFCAYZC/v///x+DfnwiEDcDACAHIBAgBykDAIVCAYk3AwAgAyAEKQMAIhAgAykDACIRfCARQgGGQv7///8fgyAQQv////8Pg358IhA3AwAgDiAQIA4pAwCFQiCJIhA3AwAgCSAQIAkpAwAiEXwgEUIBhkL+////H4MgEEL/////D4N+fCIQNwMAIAQgECAEKQMAhUIoiSIQNwMAIAMgECADKQMAIhF8IBBC/////w+DIBFCAYZC/v///x+DfnwiEDcDACAOIBAgDikDAIVCMIkiEDcDACAJIBAgCSkDACIRfCAQQv////8PgyARQgGGQv7///8fg358IhA3AwAgBCAQIAQpAwCFQgGJNwMAC+MdAQN/QQAhBEEAIAIpAwAgASkDAIU3A5CABEEAIAIpAwggASkDCIU3A5iABEEAIAIpAxAgASkDEIU3A6CABEEAIAIpAxggASkDGIU3A6iABEEAIAIpAyAgASkDIIU3A7CABEEAIAIpAyggASkDKIU3A7iABEEAIAIpAzAgASkDMIU3A8CABEEAIAIpAzggASkDOIU3A8iABEEAIAIpA0AgASkDQIU3A9CABEEAIAIpA0ggASkDSIU3A9iABEEAIAIpA1AgASkDUIU3A+CABEEAIAIpA1ggASkDWIU3A+iABEEAIAIpA2AgASkDYIU3A/CABEEAIAIpA2ggASkDaIU3A/iABEEAIAIpA3AgASkDcIU3A4CBBEEAIAIpA3ggASkDeIU3A4iBBEEAIAIpA4ABIAEpA4ABhTcDkIEEQQAgAikDiAEgASkDiAGFNwOYgQRBACACKQOQASABKQOQAYU3A6CBBEEAIAIpA5gBIAEpA5gBhTcDqIEEQQAgAikDoAEgASkDoAGFNwOwgQRBACACKQOoASABKQOoAYU3A7iBBEEAIAIpA7ABIAEpA7ABhTcDwIEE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",hash:"2b50b0d6"};class C{constructor(){this.mutex=Promise.resolve()}lock(){let A=()=>{};return this.mutex=this.mutex.then(()=>new Promise(A)),new Promise(I=>{A=I})}dispatch(A){return I(this,void 0,void 0,function*(){const I=yield this.lock();try{return yield Promise.resolve(A())}finally{I()}})}}const B="undefined"!=typeof globalThis?globalThis:"undefined"!=typeof self?self:"undefined"!=typeof window?window:global,Q=null!==(i=B.Buffer)&&void 0!==i?i:null,E=B.TextEncoder?new B.TextEncoder:null;function h(A,I){return(15&A)+(A>>6|A>>3&8)<<4|(15&I)+(I>>6|I>>3&8)}function w(A,I){const i=I.length>>1;for(let g=0;g<i;g++){const i=g<<1;A[g]=h(I.charCodeAt(i),I.charCodeAt(i+1))}}const e="a".charCodeAt(0)-10,t="0".charCodeAt(0);function o(A,I,i){let g=0;for(let C=0;C<i;C++){let i=I[C]>>>4;A[g++]=i>9?i+e:i+t,i=15&I[C],A[g++]=i>9?i+e:i+t}return String.fromCharCode.apply(null,A)}const n=null!==Q?A=>{if("string"==typeof A){const I=Q.from(A,"utf8");return new Uint8Array(I.buffer,I.byteOffset,I.length)}if(Q.isBuffer(A))return new Uint8Array(A.buffer,A.byteOffset,A.length);if(ArrayBuffer.isView(A))return new Uint8Array(A.buffer,A.byteOffset,A.byteLength);throw new Error("Invalid data type!")}:A=>{if("string"==typeof A)return E.encode(A);if(ArrayBuffer.isView(A))return new Uint8Array(A.buffer,A.byteOffset,A.byteLength);throw new Error("Invalid data type!")},f="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",r=new Uint8Array(256);for(let A=0;A<64;A++)r[f.charCodeAt(A)]=A;function F(A,I=!0){const i=A.length,g=i%3,C=[],B=i-g;for(let I=0;I<B;I+=3){const i=(A[I]<<16&16711680)+(A[I+1]<<8&65280)+(255&A[I+2]),g=f.charAt(i>>18&63)+f.charAt(i>>12&63)+f.charAt(i>>6&63)+f.charAt(63&i);C.push(g)}if(1===g){const g=A[i-1],B=f.charAt(g>>2),Q=f.charAt(g<<4&63);C.push(`${B}${Q}`),I&&C.push("==")}else if(2===g){const g=(A[i-2]<<8)+A[i-1],B=f.charAt(g>>10),Q=f.charAt(g>>4&63),E=f.charAt(g<<2&63);C.push(`${B}${Q}${E}`),I&&C.push("=")}return C.join("")}function D(A){let I=Math.floor(.75*A.length);const i=A.length;return"="===A[i-1]&&(I-=1,"="===A[i-2]&&(I-=1)),I}function a(A){const I=D(A),i=A.length,g=new Uint8Array(I);let C=0;for(let I=0;I<i;I+=4){const i=r[A.charCodeAt(I)],B=r[A.charCodeAt(I+1)],Q=r[A.charCodeAt(I+2)],E=r[A.charCodeAt(I+3)];g[C]=i<<2|B>>4,C+=1,g[C]=(15&B)<<4|Q>>2,C+=1,g[C]=(3&Q)<<6|63&E,C+=1}return g}const s=16384,U=new C,S=new Map;function c(A,i){return I(this,void 0,void 0,function*(){let g=null,C=null,B=!1;if("undefined"==typeof WebAssembly)throw new Error("WebAssembly is not supported in this environment!");const Q=()=>new DataView(g.exports.memory.buffer).getUint32(g.exports.STATE_SIZE,!0),E=U.dispatch(()=>I(this,void 0,void 0,function*(){if(!S.has(A.name)){const I=a(A.data),i=WebAssembly.compile(I.buffer);S.set(A.name,i)}const I=yield S.get(A.name);g=yield WebAssembly.instantiate(I,{})})),e=(A=null)=>{B=!0,g.exports.Hash_Init(A)},t=A=>{if(!B)throw new Error("update() called before init()");(A=>{let I=0;for(;I<A.length;){const i=A.subarray(I,I+s);I+=i.length,C.set(i),g.exports.Hash_Update(i.length)}})(n(A))},f=new Uint8Array(2*i),r=(A,I=null)=>{if(!B)throw new Error("digest() called before init()");return B=!1,g.exports.Hash_Final(I),"binary"===A?C.slice(0,i):o(f,C,i)},F=A=>"string"==typeof A?A.length<4096:A.byteLength<s;let D=F;switch(A.name){case"argon2":case"scrypt":D=()=>!0;break;case"blake2b":case"blake2s":D=(A,I)=>I<=512&&F(A);break;case"blake3":D=(A,I)=>0===I&&F(A);break;case"xxhash64":case"xxhash3":case"xxhash128":case"crc64":D=()=>!1}return yield(()=>I(this,void 0,void 0,function*(){g||(yield E);const A=g.exports.Hash_GetBuffer(),I=g.exports.memory.buffer;C=new Uint8Array(I,A,s)}))(),{getMemory:()=>C,writeMemory:(A,I=0)=>{C.set(A,I)},getExports:()=>g.exports,setMemorySize:A=>{g.exports.Hash_SetMemorySize(A);const I=g.exports.Hash_GetBuffer(),i=g.exports.memory.buffer;C=new Uint8Array(i,I,A)},init:e,update:t,digest:r,save:()=>{if(!B)throw new Error("save() can only be called after init() and before digest()");const I=g.exports.Hash_GetState(),i=Q(),C=g.exports.memory.buffer,E=new Uint8Array(C,I,i),h=new Uint8Array(4+i);return w(h,A.hash),h.set(E,4),h},load:I=>{if(!(I instanceof Uint8Array))throw new Error("load() expects an Uint8Array generated by save()");const i=g.exports.Hash_GetState(),C=Q(),E=4+C,w=g.exports.memory.buffer;if(I.length!==E)throw new Error(`Bad state length (expected ${E} bytes, got ${I.length})`);if(!function(A,I){if(A.length!==2*I.length)return!1;for(let i=0;i<I.length;i++){const g=i<<1;if(I[i]!==h(A.charCodeAt(g),A.charCodeAt(g+1)))return!1}return!0}(A.hash,I.subarray(0,4)))throw new Error("This state was written by an incompatible hash implementation");const e=I.subarray(4);new Uint8Array(w,i,C).set(e),B=!0},calculate:(A,I=null,B=null)=>{if(!D(A,I))return e(I),t(A),r("hex",B);const Q=n(A);return C.set(Q),g.exports.Hash_Calculate(Q.length,I,B),o(f,C,i)},hashLength:i}})}var k={name:"blake2b",data:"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",hash:"22cf500a"};function G(A){return!Number.isInteger(A)||A<8||A>512||A%8!=0?new Error("Invalid variant! Valid values: 8, 16, ..., 512"):null}function p(A=512,I=null){if(G(A))return Promise.reject(G(A));let i=null,g=A;if(null!==I){if(i=n(I),i.length>64)return Promise.reject(new Error("Max key length is 64 bytes"));C=A,B=i.length,g=C|B<<16}var C,B;const Q=A/8;return c(k,Q).then(A=>{g>512&&A.writeMemory(i),A.init(g);const I={init:g>512?()=>(A.writeMemory(i),A.init(g),I):()=>(A.init(g),I),update:i=>(A.update(i),I),digest:I=>A.digest(I),save:()=>A.save(),load:i=>(A.load(i),I),blockSize:128,digestSize:Q};return I})}new C;const y=new DataView(new ArrayBuffer(4));function H(A){return y.setInt32(0,A,!0),new Uint8Array(y.buffer)}function u(A,i,g){return I(this,void 0,void 0,function*(){if(g<=64){const A=yield p(8*g);return A.update(H(g)),A.update(i),A.digest("binary")}const I=Math.ceil(g/32)-2,C=new Uint8Array(g);A.init(),A.update(H(g)),A.update(i);let B=A.digest("binary");C.set(B.subarray(0,32),0);for(let i=1;i<I;i++)A.init(),A.update(B),B=A.digest("binary"),C.set(B.subarray(0,32),32*i);const Q=g-32*I;let E;return 64===Q?(E=A,E.init()):E=yield p(8*Q),E.update(B),B=E.digest("binary"),C.set(B.subarray(0,Q),32*I),C})}function Y(A){return I(this,void 0,void 0,function*(){var I;const{parallelism:i,iterations:C,hashLength:B}=A,Q=n(A.password),E=n(A.salt),h=function(A){switch(A){case"d":return 0;case"i":return 1;default:return 2}}(A.hashType),{memorySize:e}=A,t=n(null!==(I=A.secret)&&void 0!==I?I:""),[f,r]=yield Promise.all([c(g,1024),p(512)]);f.setMemorySize(1024*e+1024);const D=new Uint8Array(24),a=new DataView(D.buffer);a.setInt32(0,i,!0),a.setInt32(4,B,!0),a.setInt32(8,e,!0),a.setInt32(12,C,!0),a.setInt32(16,19,!0),a.setInt32(20,h,!0),f.writeMemory(D,1024*e),r.init(),r.update(D),r.update(H(Q.length)),r.update(Q),r.update(H(E.length)),r.update(E),r.update(H(t.length)),r.update(t),r.update(H(0));const s=4*Math.floor(e/(4*i)),U=new Uint8Array(72),S=r.digest("binary");U.set(S);for(let A=0;A<i;A++){U.set(H(0),64),U.set(H(A),68);let I=A*s,i=yield u(r,U,1024);f.writeMemory(i,1024*I),I+=1,U.set(H(1),64),i=yield u(r,U,1024),f.writeMemory(i,1024*I)}const k=new Uint8Array(1024);w(k,f.calculate(new Uint8Array([]),e));const G=yield u(r,k,B);if("hex"===A.outputType){return o(new Uint8Array(2*B),G,B)}return"encoded"===A.outputType?function(A,I,i){const g=[`m=${I.memorySize}`,`t=${I.iterations}`,`p=${I.parallelism}`].join(",");return`$argon2${I.hashType}$v=19$${g}$${F(A,!1)}$${F(i,!1)}`}(E,A,G):G})}const V=A=>{var I;if(!A||"object"!=typeof A)throw new Error("Invalid options parameter. It requires an object.");if(!A.password)throw new Error("Password must be specified");if(A.password=n(A.password),A.password.length<1)throw new Error("Password must be specified");if(!A.salt)throw new Error("Salt must be specified");if(A.salt=n(A.salt),A.salt.length<8)throw new Error("Salt should be at least 8 bytes long");if(A.secret=n(null!==(I=A.secret)&&void 0!==I?I:""),!Number.isInteger(A.iterations)||A.iterations<1)throw new Error("Iterations should be a positive number");if(!Number.isInteger(A.parallelism)||A.parallelism<1)throw new Error("Parallelism should be a positive number");if(!Number.isInteger(A.hashLength)||A.hashLength<4)throw new Error("Hash length should be at least 4 bytes.");if(!Number.isInteger(A.memorySize))throw new Error("Memory size should be specified.");if(A.memorySize<8*A.parallelism)throw new Error("Memory size should be at least 8 * parallelism.");if(void 0===A.outputType&&(A.outputType="hex"),!["hex","binary","encoded"].includes(A.outputType))throw new Error(`Insupported output type ${A.outputType}. Valid values: ['hex', 'binary', 'encoded']`)};A.argon2Verify=function(A){return I(this,void 0,void 0,function*(){(A=>{if(!A||"object"!=typeof A)throw new Error("Invalid options parameter. It requires an object.");if(void 0===A.hash||"string"!=typeof A.hash)throw new Error("Hash should be specified")})(A);const I=((A,I,i)=>{const g=I.match(/^\$argon2(id|i|d)\$v=([0-9]+)\$((?:[mtp]=[0-9]+,){2}[mtp]=[0-9]+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/);if(!g)throw new Error("Invalid hash");const[,C,B,Q,E,h]=g;if("19"!==B)throw new Error(`Unsupported version: ${B}`);const w={},e={m:"memorySize",p:"parallelism",t:"iterations"};for(const A of Q.split(",")){const[I,i]=A.split("=");w[e[I]]=Number(i)}return Object.assign(Object.assign({},w),{password:A,secret:i,hashType:C,salt:a(E),hashLength:D(h),outputType:"encoded"})})(A.password,A.hash,A.secret);V(I);const i=A.hash.lastIndexOf("$")+1;return(yield Y(I)).substring(i)===A.hash.substring(i)})},A.argon2d=function(A){return I(this,void 0,void 0,function*(){return V(A),Y(Object.assign(Object.assign({},A),{hashType:"d"}))})},A.argon2i=function(A){return I(this,void 0,void 0,function*(){return V(A),Y(Object.assign(Object.assign({},A),{hashType:"i"}))})},A.argon2id=function(A){return I(this,void 0,void 0,function*(){return V(A),Y(Object.assign(Object.assign({},A),{hashType:"id"}))})}});
}

(function () {
  'use strict';
  if (window.__robottinoContextualMemory) return;

  var STORAGE_KEY = 'robottino.contextualMemory.v1';
  var CATEGORIES = {
    preferenze: { label: 'Preferenze', defaultDays: 180 },
    progetti: { label: 'Progetti', defaultDays: 90 },
    abitudini: { label: 'Abitudini dichiarate', defaultDays: 90 },
    impostazioni: { label: 'Impostazioni', defaultDays: 365 }
  };
  var MAX_ITEMS = 120;
  var MAX_TEXT = 180;
  var SENSITIVE_PATTERNS = [
    /\b(password|passwd|chiave api|api key|token|segreto|pin|codice di verifica|otp)\b/i,
    /\b(iban|carta di credito|numero di carta|conto corrente|saldo|debito|mutuo)\b/i,
    /\b(diagnosi|malattia|farmaco|terapia|cartella clinica|disabilita|disabilità)\b/i,
    /\b(codice fiscale|documento d'identita|documento d’identità|passaporto|patente)\b/i,
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i,
    /(?:\+?\d[\s.-]?){8,}\d/,
    /\b(via|viale|piazza|corso)\s+[^,]{2,60}\s+\d{1,5}\b/i,
    /\b(latitudine|longitudine|coordinate gps)\b/i
  ];

  function nowMs() { return Date.now(); }
  function clamp(value, min, max) {
    value = Number(value);
    if (!isFinite(value)) value = min;
    return Math.max(min, Math.min(max, value));
  }
  function cleanText(value) {
    return String(value == null ? '' : value)
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function normalize(value) {
    return cleanText(value).toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function id() {
    return 'mem-' + nowMs().toString(36) + '-' +
      Math.random().toString(36).slice(2, 9);
  }
  function defaultState() {
    return {
      version: 1, enabled: false, consentedAt: null,
      categories: { preferenze: true, progetti: true, abitudini: true, impostazioni: true },
      items: [], pending: []
    };
  }
  function storage() {
    try { return window.localStorage || null; } catch (error) { return null; }
  }
  var state = defaultState();
  var mounted = false;
  var editingId = null;
  var statusEl = null;
  var listEl = null;
  var pendingEl = null;
  var masterToggle = null;
  var categoryToggles = {};
  var pendingForget = null;

  function validCategory(category) {
    return Object.prototype.hasOwnProperty.call(CATEGORIES, category);
  }
  function inferCategory(text) {
    var n = normalize(text);
    if (/\b(progetto|robottino|app|sito|libro|corso|studio|studiando|lavoro su)\b/.test(n)) return 'progetti';
    if (/\b(ogni|di solito|abitudine|mattina|sera|notte|settimana|routine|sveglio|sveglia)\b/.test(n)) return 'abitudini';
    if (/\b(voce lenta|voce veloce|volume|ascolto|movimenti calmi|movimenti vivaci|risposte brevi|risposte lunghe)\b/.test(n)) return 'impostazioni';
    return 'preferenze';
  }
  function validateCandidate(input) {
    input = input || {};
    var text = cleanText(input.text);
    var category = validCategory(input.category) ? input.category : inferCategory(text);
    if (text.length < 3) return { ok: false, error: 'Ricordo troppo breve.' };
    if (text.length > MAX_TEXT) return { ok: false, error: 'Ricordo troppo lungo: massimo ' + MAX_TEXT + ' caratteri.' };
    for (var i = 0; i < SENSITIVE_PATTERNS.length; i++) {
      if (SENSITIVE_PATTERNS[i].test(text)) {
        return { ok: false, error: 'Dato sensibile non memorizzabile.' };
      }
    }
    if (/^(oggi|ieri|domani)\b/i.test(text) && category === 'abitudini') {
      return { ok: false, error: 'Evento temporaneo non memorizzato come abitudine.' };
    }
    var days = clamp(input.expiresInDays == null
      ? CATEGORIES[category].defaultDays : input.expiresInDays, 1, 730);
    return {
      ok: true,
      value: {
        category: category, text: text,
        origin: cleanText(input.origin || 'ui').slice(0, 40),
        confidence: clamp(input.confidence == null ? 0.9 : input.confidence, 0, 1),
        expiresInDays: days
      }
    };
  }
  function prune(at) {
    at = at || nowMs();
    var before = state.items.length + state.pending.length;
    state.items = state.items.filter(function (item) {
      return item && item.expiresAt > at;
    });
    state.pending = state.pending.filter(function (item) {
      return item && item.expiresAt > at;
    });
    return before !== state.items.length + state.pending.length;
  }
  function save() {
    var store = storage();
    if (!store) return false;
    try {
      // Pending solo in sessione: mai persistente prima del consenso.
      store.setItem(STORAGE_KEY, JSON.stringify(Object.assign({}, state, { pending: [] })));
      return true;
    }
    catch (error) { return false; }
  }
  function load() {
    var store = storage();
    if (!store) return;
    try {
      var parsed = JSON.parse(store.getItem(STORAGE_KEY) || 'null');
      if (!parsed || parsed.version !== 1) return;
      state = defaultState();
      state.enabled = parsed.enabled === true;
      state.consentedAt = parsed.consentedAt || null;
      Object.keys(CATEGORIES).forEach(function (category) {
        state.categories[category] = !parsed.categories || parsed.categories[category] !== false;
      });
      state.items = Array.isArray(parsed.items) ? parsed.items.slice(0, MAX_ITEMS) : [];
      // Versioni precedenti potevano persistere pending: scartali e
      // riscrivi subito lo storage senza candidati non confermati.
      state.pending = [];
      prune();
      save();
    } catch (error) { state = defaultState(); }
  }
  function publicItem(item) {
    return {
      id: item.id, category: item.category, text: item.text,
      origin: item.origin, confidence: item.confidence,
      enabled: item.enabled !== false,
      createdAt: item.createdAt, updatedAt: item.updatedAt,
      expiresAt: item.expiresAt
    };
  }
  function add(input, options) {
    options = options || {};
    if (!state.enabled && !options.allowWhenDisabled) {
      return { ok: false, error: 'Memoria spenta: attivala nella scheda Memoria.' };
    }
    var checked = validateCandidate(input);
    if (!checked.ok) return checked;
    if (!state.categories[checked.value.category]) {
      return { ok: false, error: 'Categoria memoria disattivata.' };
    }
    var at = nowMs();
    var normalized = normalize(checked.value.text);
    var existing = state.items.find(function (item) {
      return item.category === checked.value.category &&
        normalize(item.text) === normalized;
    });
    if (existing) {
      existing.updatedAt = at;
      existing.expiresAt = at + checked.value.expiresInDays * 86400000;
      existing.confidence = Math.max(existing.confidence || 0, checked.value.confidence);
      existing.enabled = true;
      save(); render();
      return { ok: true, duplicate: true, item: publicItem(existing) };
    }
    if (state.items.length >= MAX_ITEMS) {
      return { ok: false, error: 'Memoria piena: cancella un ricordo prima di aggiungerne altri.' };
    }
    var item = {
      id: id(), category: checked.value.category, text: checked.value.text,
      origin: checked.value.origin, confidence: checked.value.confidence,
      enabled: true, createdAt: at, updatedAt: at,
      expiresAt: at + checked.value.expiresInDays * 86400000
    };
    state.items.unshift(item);
    save(); render();
    return { ok: true, item: publicItem(item) };
  }
  function proposeCandidate(input) {
    var checked = validateCandidate(Object.assign({}, input, {
      origin: 'gemini-candidato', confidence: Math.min(0.75, input && input.confidence || 0.7)
    }));
    if (!checked.ok) return checked;
    var at = nowMs();
    var candidate = {
      id: id(), category: checked.value.category, text: checked.value.text,
      origin: checked.value.origin, confidence: checked.value.confidence,
      createdAt: at, expiresAt: at + 7 * 86400000,
      expiresInDays: checked.value.expiresInDays
    };
    state.pending = state.pending.filter(function (item) {
      return normalize(item.text) !== normalize(candidate.text);
    }).slice(0, 19);
    state.pending.unshift(candidate);
    render(); // solo sessione: nessun save prima del consenso
    return { ok: true, pending: true, requiresConfirmation: true, candidate: publicItem(candidate) };
  }
  function confirmCandidate(candidateId) {
    prune();
    var index = state.pending.findIndex(function (item) { return item.id === candidateId; });
    if (index < 0) return { ok: false, error: 'Candidato non trovato.' };
    var candidate = state.pending[index];
    var result = add({
      category: candidate.category, text: candidate.text,
      origin: 'gemini-candidato-confermato', confidence: candidate.confidence,
      expiresInDays: candidate.expiresInDays
    });
    if (result.ok) {
      state.pending.splice(index, 1);
      save(); render();
    }
    return result;
  }
  function rejectCandidate(candidateId) {
    var before = state.pending.length;
    state.pending = state.pending.filter(function (item) { return item.id !== candidateId; });
    render();
    return { ok: state.pending.length !== before };
  }
  function update(itemId, input) {
    var item = state.items.find(function (entry) { return entry.id === itemId; });
    if (!item) return { ok: false, error: 'Ricordo non trovato.' };
    var checked = validateCandidate(Object.assign({}, input, {
      origin: item.origin, confidence: item.confidence
    }));
    if (!checked.ok) return checked;
    item.category = checked.value.category;
    item.text = checked.value.text;
    item.updatedAt = nowMs();
    item.expiresAt = item.updatedAt + checked.value.expiresInDays * 86400000;
    save(); render();
    return { ok: true, item: publicItem(item) };
  }
  function remove(itemId) {
    var before = state.items.length;
    state.items = state.items.filter(function (item) { return item.id !== itemId; });
    save(); render();
    return { ok: state.items.length !== before };
  }
  function setItemEnabled(itemId, enabled) {
    var item = state.items.find(function (entry) { return entry.id === itemId; });
    if (!item) return { ok: false };
    item.enabled = enabled === true;
    item.updatedAt = nowMs();
    save(); render();
    return { ok: true, item: publicItem(item) };
  }
  function setEnabled(enabled) {
    state.enabled = enabled === true;
    if (state.enabled && !state.consentedAt) state.consentedAt = nowMs();
    save(); render();
    return getState();
  }
  function setCategoryEnabled(category, enabled) {
    if (!validCategory(category)) return { ok: false };
    state.categories[category] = enabled === true;
    save(); render();
    return { ok: true, categories: Object.assign({}, state.categories) };
  }
  function clearAll() {
    state.items = [];
    state.pending = [];
    save(); render();
    return { ok: true };
  }
  function activeItems() {
    prune();
    if (!state.enabled) return [];
    return state.items.filter(function (item) {
      return item.enabled !== false && state.categories[item.category];
    });
  }
  function relevantFor(query, limit) {
    var words = normalize(query).split(' ').filter(function (word) { return word.length > 3; });
    if (!words.length) return [];
    return activeItems().map(function (item) {
      var haystack = normalize(item.category + ' ' + item.text);
      var score = words.reduce(function (sum, word) {
        return sum + (haystack.indexOf(word) >= 0 ? 1 : 0);
      }, 0);
      return { item: item, score: score };
    }).filter(function (entry) { return entry.score > 0; })
      .sort(function (a, b) { return b.score - a.score || b.item.updatedAt - a.item.updatedAt; })
      .slice(0, clamp(limit || 3, 1, 3))
      .map(function (entry) {
        return {
          category: entry.item.category,
          // Dichiarato onestamente: testo breve esatto selezionato,
          // non un'astrazione generata.
          kind: 'testo-breve-selezionato',
          text: entry.item.text,
          confidence: entry.item.confidence,
          expiresAt: entry.item.expiresAt
        };
      });
  }
  function abstractForGemini(query) {
    var relevant = relevantFor(query, 3);
    return relevant.length ? { memories: relevant } : null;
  }
  function abstractForBehavior() {
    var items = activeItems();
    var text = normalize(items.map(function (item) { return item.text; }).join(' '));
    function has(pattern) { return pattern.test(text); }
    var counts = {};
    Object.keys(CATEGORIES).forEach(function (category) {
      counts[category] = items.filter(function (item) { return item.category === category; }).length;
    });
    return {
      enabled: state.enabled,
      counts: counts,
      total: items.length,
      calm: has(/\b(calmo|calma|tranquillo|tranquilla|movimenti lenti|risposte brevi)\b/),
      playful: has(/\b(giocoso|giocosa|balla|danza|divertente|vivace)\b/),
      social: has(/\b(saluta|socievole|compagnia|parlare|conversazione)\b/),
      quiet: has(/\b(silenzio|quieto|quieta|non disturbare|sera tranquilla)\b/),
      projectFocus: counts.progetti > 0,
      initiative: has(/\b(non disturbare|silenzio|calmo|calma)\b/) ? 0.35 :
        has(/\b(giocoso|vivace|sorprendimi|iniziativa)\b/) ? 0.75 : 0.55,
      sociability: has(/\b(saluta|socievole|compagnia)\b/) ? 0.8 : 0.6,
      expressivity: has(/\b(espressivo|espressiva|teatrale)\b/) ? 0.8 :
        has(/\b(discreto|discreta|sobrio|sobria)\b/) ? 0.35 : 0.6
    };
  }
  function handleExplicitCommand(rawText) {
    var raw = cleanText(rawText);
    var n = normalize(raw);
    if (/^(attiva|accendi) (la )?memoria$/.test(n)) {
      setEnabled(true);
      return { ok: true, handled: true, silent: true, action: 'memory-on' };
    }
    if (/^(disattiva|spegni) (la )?memoria$/.test(n)) {
      setEnabled(false);
      return { ok: true, handled: true, silent: true, action: 'memory-off' };
    }
    if (/^(cancella|elimina) (tutta )?(la )?memoria$/.test(n)) {
      clearAll();
      return { ok: true, handled: true, silent: true, action: 'memory-clear' };
    }
    var remember = raw.match(/^(?:robottino[, ]*)?ricorda(?:ti)?\s+(?:che\s+)?(.+)$/i);
    if (remember) {
      if (!state.enabled) {
        var pending = proposeCandidate({ text: remember[1], confidence: 0.95 });
        setStatus('Memoria spenta: candidato in attesa nella scheda Memoria.');
        return { ok: pending.ok, handled: true, silent: true,
          action: 'memory-pending-consent', result: pending };
      }
      var added = add({ text: remember[1], origin: 'esplicito-utente', confidence: 0.95 });
      setStatus(added.ok ? 'Ricordo salvato localmente.' : added.error);
      return { ok: added.ok, handled: true, silent: true,
        action: 'memory-add', result: added };
    }
    if (/^(conferma dimentica|conferma cancellazione ricordo)$/.test(n)) {
      if (!pendingForget || pendingForget.expiresAt <= nowMs()) {
        pendingForget = null;
        return { ok: false, handled: true, silent: true,
          action: 'memory-forget-confirm-expired', removed: 0 };
      }
      var confirmedIds = pendingForget.ids.slice();
      pendingForget = null;
      var removedConfirmed = 0;
      confirmedIds.forEach(function (itemId) {
        if (remove(itemId).ok) removedConfirmed++;
      });
      return { ok: true, handled: true, silent: true,
        action: 'memory-forget-confirmed', removed: removedConfirmed };
    }
    if (/^(?:robottino[, ]*)?(?:dimentica|cancella il ricordo)[!.? ]*$/i.test(raw)) {
      return { ok: false, handled: true, silent: true,
        action: 'memory-forget-too-generic', removed: 0, requiresSpecific: true };
    }
    var forget = raw.match(/^(?:robottino[, ]*)?(?:dimentica|cancella il ricordo)\s+(?:che\s+)?(.+)$/i);
    if (forget) {
      var needle = normalize(forget[1]);
      var genericWords = ['tutto','tutta','memoria','ricordo','ricordi','cosa','che','mi','piace','preferisco','voglio','sono','ho'];
      var needleWords = needle.split(' ').filter(Boolean);
      var tooGeneric = needle.length < 4 || !needleWords.length ||
        needleWords.every(function (word) { return genericWords.indexOf(word) >= 0; });
      if (tooGeneric) {
        return { ok: false, handled: true, silent: true,
          action: 'memory-forget-too-generic', removed: 0, requiresSpecific: true };
      }
      var matches = state.items.filter(function (item) {
        var itemText = normalize(item.text);
        return itemText === needle || itemText.indexOf(needle) >= 0;
      });
      if (matches.length > 1) {
        pendingForget = {
          ids: matches.map(function (item) { return item.id; }),
          expiresAt: nowMs() + 60000
        };
        setStatus('Più ricordi corrispondono: di “conferma dimentica” entro un minuto per cancellarli.');
        return { ok: false, handled: true, silent: true,
          action: 'memory-forget-confirmation-required', removed: 0,
          matches: matches.length, requiresConfirmation: true };
      }
      if (matches.length === 1) remove(matches[0].id);
      return { ok: matches.length === 1, handled: true, silent: true,
        action: 'memory-forget', removed: matches.length };
    }
    if (/^(cosa|che cosa) ricordi/.test(n)) {
      return { ok: true, handled: true, silent: true, action: 'memory-list',
        abstract: abstractForBehavior() };
    }
    return { ok: false, handled: false };
  }

  /* ---- Export/import cifrato -------------------------------------------
   * Formato @2 (nuovi export): Argon2id v19, m=32768 KiB, t=3, p=1,
   * salt casuale 16 byte, chiave 32 byte, AES-GCM-256 con IV casuale
   * 12 byte e AAD che lega formato, parametri KDF, salt e IV al testo
   * cifrato (manomissioni dell'intestazione fanno fallire la decifratura).
   * Parametri scelti per Galaxy A15: sopra il minimo OWASP
   * (19 MiB, t=2, p=1), memoria WASM contenuta (32 MiB), una sola corsia
   * perché il WASM nel browser è single-thread.
   * Formato @1 (solo lettura): PBKDF2-SHA256 150000, come i vecchi export.
   */
  var EXPORT_FORMAT_V2 = 'robottino-contextual-memory-encrypted@2';
  var EXPORT_FORMAT_V1 = 'robottino-contextual-memory-encrypted@1';
  var ARGON2_PARAMS = {
    version: 19, memoryKiB: 32768, iterations: 3, parallelism: 1,
    hashLength: 32, saltBytes: 16
  };
  var MAX_IMPORT_CHARS = 4 * 1024 * 1024;
  var MAX_CIPHER_BYTES = 2 * 1024 * 1024;
  var ARGON2_WORKER_TIMEOUT_MS = 60000;

  function bytesToBase64(bytes) {
    var binary = '';
    for (var i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(binary);
  }
  function base64ToBytes(value, label) {
    if (typeof value !== 'string' || !value.length || value.length % 4 !== 0 ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) {
      throw new Error('File memoria non valido: ' + label + ' non è base64.');
    }
    var binary;
    try { binary = atob(value); }
    catch (error) { throw new Error('File memoria non valido: ' + label + '.'); }
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }
  function requireSubtle() {
    if (!window.crypto || !crypto.subtle) {
      throw new Error('Cifratura non disponibile in questo contesto (serve HTTPS o localhost).');
    }
  }
  function argon2Lib() {
    var lib = (window && window.hashwasm) ||
      (typeof globalThis !== 'undefined' && globalThis.hashwasm);
    if (lib && lib.argon2id) return lib;
    __robottinoArgon2UMD.call(window);
    lib = (window && window.hashwasm) ||
      (typeof globalThis !== 'undefined' && globalThis.hashwasm);
    if (!lib || !lib.argon2id) {
      throw new Error('Argon2id non disponibile: export annullato, nessun fallback PBKDF2.');
    }
    return lib;
  }
  function workerUnavailableError() {
    var error = new Error('Web Worker Argon2id non disponibile.');
    error.code = 'argon2-worker-unavailable';
    return error;
  }
  function deriveArgon2idInWorker(passphrase, salt, params) {
    return new Promise(function (resolve, reject) {
      var WorkerCtor = window.Worker;
      var BlobCtor = window.Blob || (typeof Blob !== 'undefined' ? Blob : null);
      var UrlApi = window.URL || (typeof URL !== 'undefined' ? URL : null);
      if (!WorkerCtor || !BlobCtor || !UrlApi || !UrlApi.createObjectURL) {
        reject(workerUnavailableError());
        return;
      }
      var handler =
        'self.onmessage=function(e){var d=e.data;' +
        'self.hashwasm.argon2id({password:d.passphrase,salt:new Uint8Array(d.salt),' +
        'iterations:d.iterations,parallelism:d.parallelism,memorySize:d.memoryKiB,' +
        'hashLength:d.hashLength,outputType:"binary"})' +
        '.then(function(key){self.postMessage({ok:true,key:key},[key.buffer]);})' +
        '.catch(function(err){self.postMessage({ok:false,error:String(err&&err.message||err)});});};';
      var source = '(' + __robottinoArgon2UMD.toString() + ').call(self);' + handler;
      var url = null;
      var worker = null;
      var settled = false;
      function finish(fn, value) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        // Terminare il worker libera anche la memoria lineare WASM.
        if (worker) { try { worker.terminate(); } catch (error) {} }
        if (url && UrlApi.revokeObjectURL) {
          try { UrlApi.revokeObjectURL(url); } catch (error) {}
        }
        fn(value);
      }
      var timer = setTimeout(function () {
        var error = new Error('Argon2id troppo lento su questo dispositivo: operazione annullata, memoria invariata.');
        error.code = 'argon2-timeout';
        finish(reject, error);
      }, ARGON2_WORKER_TIMEOUT_MS);
      try {
        url = UrlApi.createObjectURL(new BlobCtor([source], { type: 'text/javascript' }));
        worker = new WorkerCtor(url);
      } catch (error) {
        finish(reject, workerUnavailableError());
        return;
      }
      worker.onmessage = function (event) {
        var data = event && event.data;
        if (data && data.ok) finish(resolve, new Uint8Array(data.key));
        else finish(reject, new Error('Derivazione Argon2id fallita: ' +
          (data && data.error ? data.error : 'errore sconosciuto')));
      };
      worker.onerror = function () { finish(reject, workerUnavailableError()); };
      try {
        worker.postMessage({
          passphrase: passphrase, salt: Array.from(salt),
          iterations: params.iterations, parallelism: params.parallelism,
          memoryKiB: params.memoryKiB, hashLength: params.hashLength
        });
      } catch (error) {
        finish(reject, workerUnavailableError());
      }
    });
  }
  function deriveArgon2idOnMainThread(passphrase, salt, params) {
    // Lascia dipingere lo stato "in corso" prima del calcolo sincrono WASM,
    // che sul thread principale blocca l'interfaccia per la sua durata.
    return new Promise(function (resolve) { setTimeout(resolve, 30); })
      .then(function () {
        return argon2Lib().argon2id({
          password: passphrase, salt: salt,
          iterations: params.iterations, parallelism: params.parallelism,
          memorySize: params.memoryKiB, hashLength: params.hashLength,
          outputType: 'binary'
        });
      });
  }
  function deriveArgon2idBytes(passphrase, salt, params) {
    return deriveArgon2idInWorker(passphrase, salt, params)
      .catch(function (error) {
        if (error && error.code === 'argon2-worker-unavailable') {
          return deriveArgon2idOnMainThread(passphrase, salt, params);
        }
        throw error;
      });
  }
  function importAesKey(keyBytes) {
    return crypto.subtle.importKey('raw', keyBytes, { name: 'AES-GCM' },
      false, ['encrypt', 'decrypt']).then(function (key) {
      keyBytes.fill(0);
      return key;
    }, function (error) {
      keyBytes.fill(0);
      throw error;
    });
  }
  function deriveArgon2idKey(passphrase, salt, params) {
    return deriveArgon2idBytes(passphrase, salt, params).then(importAesKey);
  }
  function deriveLegacyPbkdf2Key(passphrase, salt) {
    // Solo lettura export @1 già esistenti. Mai usato per nuovi export.
    return crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase),
      'PBKDF2', false, ['deriveKey']).then(function (material) {
      return crypto.subtle.deriveKey({
        name: 'PBKDF2', salt: salt, iterations: 150000, hash: 'SHA-256'
      }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  function headerAad(format, kdf, saltB64, ivB64) {
    return new TextEncoder().encode(JSON.stringify([
      format, kdf.name, kdf.version, kdf.memoryKiB, kdf.iterations,
      kdf.parallelism, kdf.hashLength, saltB64, ivB64
    ]));
  }
  function exportEncrypted(passphrase) {
    if (!passphrase || passphrase.length < 8) {
      return Promise.reject(new Error('Passphrase export: almeno 8 caratteri (meglio una frase lunga).'));
    }
    try { requireSubtle(); } catch (error) { return Promise.reject(error); }
    var salt = crypto.getRandomValues(new Uint8Array(ARGON2_PARAMS.saltBytes));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var kdf = {
      name: 'Argon2id', version: ARGON2_PARAMS.version,
      memoryKiB: ARGON2_PARAMS.memoryKiB, iterations: ARGON2_PARAMS.iterations,
      parallelism: ARGON2_PARAMS.parallelism, hashLength: ARGON2_PARAMS.hashLength,
      library: 'hash-wasm@4.13.0'
    };
    var saltB64 = bytesToBase64(salt);
    var ivB64 = bytesToBase64(iv);
    return deriveArgon2idKey(passphrase, salt, ARGON2_PARAMS).then(function (key) {
      return crypto.subtle.encrypt({
        name: 'AES-GCM', iv: iv,
        additionalData: headerAad(EXPORT_FORMAT_V2, kdf, saltB64, ivB64)
      }, key, new TextEncoder().encode(
        JSON.stringify(Object.assign({}, state, { pending: [] }))));
    }).then(function (cipher) {
      return JSON.stringify({
        format: EXPORT_FORMAT_V2,
        kdf: kdf, cipher: 'AES-GCM-256',
        salt: saltB64, iv: ivB64,
        createdAt: new Date().toISOString(),
        data: bytesToBase64(new Uint8Array(cipher))
      }, null, 2);
    });
  }
  function parseImportEnvelope(payload) {
    if (typeof payload !== 'string' || !payload.trim()) {
      throw new Error('File memoria non valido.');
    }
    if (payload.length > MAX_IMPORT_CHARS) {
      throw new Error('File memoria troppo grande.');
    }
    var parsed;
    try { parsed = JSON.parse(payload); }
    catch (error) { throw new Error('File memoria non valido.'); }
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Formato memoria cifrata non riconosciuto.');
    }
    if (parsed.cipher !== 'AES-GCM-256') {
      throw new Error('Cifrario export non riconosciuto.');
    }
    var iv = base64ToBytes(parsed.iv, 'iv');
    if (iv.length !== 12) throw new Error('File memoria non valido: iv.');
    var data = base64ToBytes(parsed.data, 'data');
    if (data.length < 17 || data.length > MAX_CIPHER_BYTES) {
      throw new Error('File memoria non valido: dimensione dati.');
    }
    if (parsed.format === EXPORT_FORMAT_V1) {
      if (parsed.kdf !== 'PBKDF2-SHA256-150000') {
        throw new Error('Export legacy con KDF non riconosciuta.');
      }
      var legacySalt = base64ToBytes(parsed.salt, 'salt');
      if (legacySalt.length !== 16) throw new Error('File memoria non valido: salt.');
      return { format: parsed.format, legacy: true, salt: legacySalt, iv: iv, data: data };
    }
    if (parsed.format !== EXPORT_FORMAT_V2) {
      throw new Error('Formato memoria cifrata non riconosciuto.');
    }
    // Compatibilità in sola lettura con lo schema @2 locale precedente
    // (kdf stringa + kdfParams, 19 MiB/t=2): mai più prodotto in export.
    var localV2 = parsed.kdf === 'Argon2id' &&
      parsed.kdfParams && typeof parsed.kdfParams === 'object';
    var kdf = localV2 ? parsed.kdfParams : (parsed.kdf || {});
    var params = {
      version: localV2 ? 19 : kdf.version, memoryKiB: kdf.memoryKiB,
      iterations: kdf.iterations, parallelism: kdf.parallelism,
      hashLength: kdf.hashLength
    };
    var integers = [params.version, params.memoryKiB, params.iterations,
      params.parallelism, params.hashLength];
    if ((!localV2 && kdf.name !== 'Argon2id') ||
        integers.some(function (value) {
          return !Number.isInteger(value);
        })) {
      throw new Error('Parametri Argon2id non validi.');
    }
    // Limiti anti-DoS e pavimento di sicurezza: un file manomesso non deve
    // poter chiedere memoria/tempo illimitati né abbassare il costo KDF
    // sotto le combinazioni equivalenti OWASP (m>=7 MiB, m*t>=35840 KiB).
    if (params.version !== 19 ||
        params.memoryKiB < 7168 || params.memoryKiB > 131072 ||
        params.iterations < 1 || params.iterations > 10 ||
        params.parallelism < 1 || params.parallelism > 4 ||
        params.hashLength !== 32 ||
        params.memoryKiB * params.iterations < 35840) {
      throw new Error('Parametri Argon2id fuori dai limiti accettati.');
    }
    var salt = base64ToBytes(parsed.salt, 'salt');
    if (salt.length < 16 || salt.length > 32) {
      throw new Error('File memoria non valido: salt.');
    }
    return {
      format: parsed.format, legacy: false, params: params,
      salt: salt, iv: iv, data: data,
      aad: localV2
        ? new TextEncoder().encode(JSON.stringify({
            format: EXPORT_FORMAT_V2, kdf: 'Argon2id',
            kdfParams: {
              memoryKiB: params.memoryKiB, iterations: params.iterations,
              parallelism: params.parallelism, hashLength: params.hashLength
            },
            cipher: 'AES-GCM-256', salt: parsed.salt, iv: parsed.iv
          }))
        : headerAad(parsed.format, {
            name: 'Argon2id', version: params.version,
            memoryKiB: params.memoryKiB, iterations: params.iterations,
            parallelism: params.parallelism, hashLength: params.hashLength
          }, parsed.salt, parsed.iv)
    };
  }
  function importEncrypted(payload, passphrase) {
    if (!passphrase) {
      return Promise.reject(new Error('Passphrase import mancante.'));
    }
    try { requireSubtle(); } catch (error) { return Promise.reject(error); }
    var envelope;
    try { envelope = parseImportEnvelope(payload); }
    catch (error) { return Promise.reject(error); }
    var keyPromise = envelope.legacy
      ? deriveLegacyPbkdf2Key(passphrase, envelope.salt)
      : deriveArgon2idKey(passphrase, envelope.salt, envelope.params);
    return keyPromise.then(function (key) {
      var algorithm = { name: 'AES-GCM', iv: envelope.iv };
      if (!envelope.legacy) algorithm.additionalData = envelope.aad;
      return crypto.subtle.decrypt(algorithm, key, envelope.data);
    }).then(function (plain) {
      var imported = JSON.parse(new TextDecoder().decode(plain));
      if (!imported || imported.version !== 1 || !Array.isArray(imported.items)) {
        throw new Error('Contenuto memoria non valido.');
      }
      var clean = defaultState();
      clean.enabled = imported.enabled === true;
      clean.consentedAt = imported.consentedAt || null;
      Object.keys(CATEGORIES).forEach(function (category) {
        clean.categories[category] = !imported.categories || imported.categories[category] !== false;
      });
      var seenIds = {};
      imported.items.slice(0, MAX_ITEMS).forEach(function (item) {
        var checked = validateCandidate(item);
        var expiresAt = Number(item.expiresAt);
        if (!checked.ok || !(expiresAt > nowMs()) ||
            expiresAt > nowMs() + 730 * 86400000) return;
        var itemId = cleanText(item.id || id());
        if (seenIds[itemId]) itemId = id();
        seenIds[itemId] = true;
        clean.items.push({
          id: itemId, category: checked.value.category,
          text: checked.value.text, origin: 'import-cifrato',
          confidence: checked.value.confidence, enabled: item.enabled !== false,
          createdAt: Number(item.createdAt) || nowMs(),
          updatedAt: Number(item.updatedAt) || nowMs(),
          expiresAt: expiresAt
        });
      });
      state = clean;
      save(); render();
      return getState();
    });
  }

  function getState() {
    prune();
    return {
      enabled: state.enabled, consentedAt: state.consentedAt,
      categories: Object.assign({}, state.categories),
      items: state.items.map(publicItem),
      pending: state.pending.map(publicItem),
      abstract: abstractForBehavior()
    };
  }
  function setStatus(message) {
    if (statusEl) statusEl.textContent = message;
  }
  function element(tag, text, className) {
    var node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function render() {
    if (!mounted) return;
    prune();
    masterToggle.checked = state.enabled;
    Object.keys(CATEGORIES).forEach(function (category) {
      categoryToggles[category].checked = state.categories[category];
    });
    listEl.textContent = '';
    if (!state.items.length) {
      listEl.appendChild(element('p', 'Nessun ricordo salvato.', 'note'));
    }
    state.items.forEach(function (item) {
      var row = element('div', null, 'memoryRow');
      var main = element('div');
      main.appendChild(element('strong', CATEGORIES[item.category].label + ': ' + item.text));
      main.appendChild(element('small',
        'Origine ' + item.origin + ' · certezza ' + Math.round(item.confidence * 100) +
        '% · scade ' + new Date(item.expiresAt).toLocaleDateString('it-IT') +
        (item.enabled === false ? ' · disattivato' : '')));
      row.appendChild(main);
      var actions = element('div', null, 'memoryActions');
      [['Modifica', function () { startEdit(item); }],
       [item.enabled === false ? 'Attiva' : 'Disattiva', function () {
         setItemEnabled(item.id, item.enabled === false);
       }],
       ['Cancella', function () { remove(item.id); }]].forEach(function (pair) {
        var button = element('button', pair[0]);
        button.type = 'button';
        button.addEventListener('click', pair[1]);
        actions.appendChild(button);
      });
      row.appendChild(actions);
      listEl.appendChild(row);
    });
    pendingEl.textContent = '';
    if (state.pending.length) {
      pendingEl.appendChild(element('strong', 'Candidati da confermare'));
      state.pending.forEach(function (item) {
        var row = element('div', null, 'memoryRow');
        row.appendChild(element('span', CATEGORIES[item.category].label + ': ' + item.text));
        var actions = element('div', null, 'memoryActions');
        [['Conferma', function () { confirmCandidate(item.id); }],
         ['Rifiuta', function () { rejectCandidate(item.id); }]].forEach(function (pair) {
          var button = element('button', pair[0]);
          button.type = 'button';
          button.addEventListener('click', pair[1]);
          actions.appendChild(button);
        });
        row.appendChild(actions);
        pendingEl.appendChild(row);
      });
    }
  }
  function startEdit(item) {
    editingId = item.id;
    document.getElementById('memoryText').value = item.text;
    document.getElementById('memoryCategory').value = item.category;
    document.getElementById('memoryDays').value =
      Math.max(1, Math.round((item.expiresAt - nowMs()) / 86400000));
    setStatus('Modifica il ricordo e tocca Salva ricordo.');
  }
  function mount() {
    if (mounted) return true;
    var tabs = document.getElementById('tabs');
    var main = document.querySelector('#sheet main');
    if (!tabs || !main) return false;
    var style = element('style');
    style.textContent =
      '.memoryRow{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid rgba(255,255,255,.16)}' +
      '.memoryRow small{display:block;opacity:.78;margin-top:3px}.memoryActions{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}' +
      '.memoryActions button{min-height:36px}.memoryGrid{display:grid;gap:8px}.memoryGrid input,.memoryGrid select,.memoryGrid textarea{width:100%;padding:10px;border:0;border-radius:10px;font-size:15px}';
    document.head.appendChild(style);

    var panel = element('section', null, 'panel lab-panel');
    panel.id = 'panel-memoria';
    panel.appendChild(element('label', 'Memoria locale contestuale', 'field'));
    panel.appendChild(element('p',
      'Spenta al primo avvio. Conserva solo preferenze, progetti, abitudini dichiarate e impostazioni autorizzate. ' +
      'Niente trascrizioni intere, audio, immagini o dati sensibili. I candidati restano solo in sessione finché li confermi. ' +
      'A Gemini vanno al massimo tre testi brevi selezionati per il turno corrente. Le emozioni restano separate e temporanee. ' +
      'Nuovi export cifrati con Argon2id (32 MiB, 3 iterazioni) + AES-GCM-256; i vecchi export PBKDF2 si possono solo importare.', 'note'));

    var masterLabel = element('label', null, 'checkRow');
    masterToggle = element('input');
    masterToggle.type = 'checkbox';
    masterToggle.id = 'memoryEnabled';
    masterToggle.addEventListener('change', function () {
      setEnabled(masterToggle.checked);
      setStatus(masterToggle.checked ? 'Memoria attiva solo su questo dispositivo.' : 'Memoria disattivata.');
    });
    masterLabel.appendChild(masterToggle);
    masterLabel.appendChild(document.createTextNode(' Attiva memoria locale'));
    panel.appendChild(masterLabel);

    Object.keys(CATEGORIES).forEach(function (category) {
      var label = element('label', null, 'checkRow');
      var toggle = element('input');
      toggle.type = 'checkbox';
      toggle.addEventListener('change', function () {
        setCategoryEnabled(category, toggle.checked);
      });
      categoryToggles[category] = toggle;
      label.appendChild(toggle);
      label.appendChild(document.createTextNode(' ' + CATEGORIES[category].label));
      panel.appendChild(label);
    });

    var form = element('div', null, 'memoryGrid');
    var categorySelect = element('select');
    categorySelect.id = 'memoryCategory';
    Object.keys(CATEGORIES).forEach(function (category) {
      var option = element('option', CATEGORIES[category].label);
      option.value = category;
      categorySelect.appendChild(option);
    });
    var textInput = element('input');
    textInput.id = 'memoryText';
    textInput.maxLength = MAX_TEXT;
    textInput.placeholder = 'Es. Preferisco risposte brevi';
    var daysInput = element('input');
    daysInput.id = 'memoryDays';
    daysInput.type = 'number';
    daysInput.min = '1'; daysInput.max = '730'; daysInput.value = '180';
    var saveButton = element('button', 'Salva ricordo');
    saveButton.type = 'button';
    saveButton.addEventListener('click', function () {
      var input = {
        category: categorySelect.value, text: textInput.value,
        origin: 'ui', confidence: 1, expiresInDays: Number(daysInput.value)
      };
      var result = editingId ? update(editingId, input) : add(input);
      if (result.ok) {
        editingId = null;
        textInput.value = '';
        setStatus('Ricordo salvato localmente.');
      } else setStatus(result.error);
    });
    form.appendChild(categorySelect);
    form.appendChild(textInput);
    form.appendChild(daysInput);
    form.appendChild(saveButton);
    panel.appendChild(form);

    pendingEl = element('div');
    panel.appendChild(pendingEl);
    listEl = element('div');
    panel.appendChild(listEl);

    var transfer = element('div', null, 'memoryGrid');
    var passphrase = element('input');
    passphrase.type = 'password';
    passphrase.id = 'memoryPassphrase';
    passphrase.placeholder = 'Passphrase export/import cifrato';
    passphrase.autocomplete = 'new-password';
    var transferText = element('textarea');
    transferText.id = 'memoryTransfer';
    transferText.rows = 4;
    transferText.placeholder = 'Export cifrato';
    var exportButton = element('button', 'Esporta cifrato');
    exportButton.type = 'button';
    exportButton.id = 'memoryExport';
    var importButton = element('button', 'Importa cifrato');
    importButton.type = 'button';
    importButton.id = 'memoryImport';
    var clearButton = element('button', 'Cancella tutta la memoria');
    clearButton.type = 'button';
    var transferBusy = false;
    function setTransferBusy(busy, message) {
      transferBusy = busy;
      passphrase.disabled = busy;
      transferText.disabled = busy;
      exportButton.disabled = busy;
      importButton.disabled = busy;
      clearButton.disabled = busy;
      if (message) setStatus(message);
    }
    exportButton.addEventListener('click', function () {
      if (transferBusy) return;
      setTransferBusy(true, 'Cifratura Argon2id in corso: qualche istante…');
      exportEncrypted(passphrase.value).then(function (payload) {
        transferText.value = payload;
        setTransferBusy(false, 'Export cifrato Argon2id pronto da copiare.');
      }).catch(function (error) {
        setTransferBusy(false, error.message);
      });
    });
    importButton.addEventListener('click', function () {
      if (transferBusy) return;
      setTransferBusy(true, 'Decifratura in corso: qualche istante…');
      importEncrypted(transferText.value, passphrase.value).then(function () {
        setTransferBusy(false, 'Memoria importata e validata.');
      }).catch(function (error) {
        setTransferBusy(false, 'Import non riuscito: ' + error.message);
      });
    });
    clearButton.addEventListener('click', function () {
      if (transferBusy) return;
      clearAll();
      setStatus('Memoria cancellata da questo dispositivo.');
    });
    transfer.appendChild(passphrase);
    transfer.appendChild(transferText);
    transfer.appendChild(exportButton);
    transfer.appendChild(importButton);
    transfer.appendChild(clearButton);
    panel.appendChild(transfer);
    statusEl = element('p', '', 'note');
    statusEl.setAttribute('role', 'status');
    panel.appendChild(statusEl);
    main.appendChild(panel);

    var tab = element('button', 'Memoria');
    tab.type = 'button';
    tab.dataset.panel = 'panel-memoria';
    tab.addEventListener('click', function () {
      var wasOpen = panel.classList.contains('open');
      document.querySelectorAll('section.panel').forEach(function (entry) {
        entry.classList.remove('open');
      });
      document.querySelectorAll('#tabs button').forEach(function (entry) {
        entry.classList.remove('on');
      });
      if (!wasOpen) {
        panel.classList.add('open');
        tab.classList.add('on');
        render();
      }
      document.body.classList.toggle('panel-open', !wasOpen);
    });
    tabs.appendChild(tab);
    mounted = true;
    render();
    return true;
  }

  load();
  if (document && document.addEventListener) {
    if (!mount()) document.addEventListener('DOMContentLoaded', mount, { once: true });
  }

  window.__robottinoContextualMemory = {
    getState: getState,
    setEnabled: setEnabled,
    setCategoryEnabled: setCategoryEnabled,
    add: add,
    update: update,
    remove: remove,
    setItemEnabled: setItemEnabled,
    clearAll: clearAll,
    proposeCandidate: proposeCandidate,
    confirmCandidate: confirmCandidate,
    rejectCandidate: rejectCandidate,
    handleExplicitCommand: handleExplicitCommand,
    relevantFor: relevantFor,
    abstractForGemini: abstractForGemini,
    abstractForBehavior: abstractForBehavior,
    exportEncrypted: exportEncrypted,
    importEncrypted: importEncrypted,
    validateCandidate: validateCandidate,
    categories: Object.assign({}, CATEGORIES),
    exportFormat: EXPORT_FORMAT_V2,
    argon2Params: Object.assign({}, ARGON2_PARAMS),
    _test: {
      prune: prune, normalize: normalize,
      deriveArgon2idBytes: deriveArgon2idBytes,
      parseImportEnvelope: parseImportEnvelope
    }
  };
})();
