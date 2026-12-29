import { readFile } from 'node:fs/promises';
import { course } from '../src/rules.js';
import { briefFor } from '../src/prompt.js';

const gates = course(JSON.parse(await readFile('assets/course.json', 'utf8')));
console.log(briefFor(gates));
