import {compile} from 'mdsvex';
import fs from 'node:fs/promises';
const filename='../support-kb/src/routes/kb/incidents/4471/follow-up/+page.svx';
const data=await compile(await fs.readFile(filename,'utf8'),{filename});
console.log(data.code.slice(0,1000));

