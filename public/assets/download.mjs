import {writeFile} from 'node:fs/promises';
const url='https://assets.micron.com/adobe/assets/urn:aaid:aem:652506f6-3869-4e9b-a1bd-d5b4209f850c/as/Micron-logo-white.svg';
try{const response=await fetch(url,{signal:AbortSignal.timeout(8000)});if(!response.ok)throw Error('Asset unavailable');const svg=await response.text();if(!/<svg[\s>]/.test(svg))throw Error('Unexpected asset');await writeFile(new URL('./micron.svg',import.meta.url),svg);}catch{console.warn('Micron logo unavailable. The portal will display its text fallback.');}
