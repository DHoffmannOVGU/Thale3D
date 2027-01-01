// Unpacks the baked data: base64 text of zlib-compressed numbers
export const bytes = async s => { const b = Uint8Array.fromBase64?.(s) || Uint8Array.from(atob(s), c => c.charCodeAt(0)); return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(); };
