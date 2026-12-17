const assert = require("node:assert/strict");
const A = require("./logic.js");
const tests = [
 ["valid sample passes",()=>assert.deepEqual(A.validate(A.good).errors,[])],
 ["broken sample detects uncovered and unknown requirements",()=>{const e=A.validate(A.bad).errors; assert.equal(e.length,3);assert(e.some(x=>x.includes("R3")));assert(e.some(x=>x.includes("R99")));}],
 ["reject malformed structure",()=>assert(A.validate({}).errors.length===3)],
 ["reject duplicate requirement",()=>{const d=structuredClone(A.good);d.requirements.push(d.requirements[0]);assert(A.validate(d).errors.some(x=>x.includes("Дублирующийся")));}],
 ["reject missing test fields",()=>{const d=structuredClone(A.good);d.tests[0].expected="";assert(A.validate(d).errors.length>0);}],
 ["flag assumptions",()=>{const d=structuredClone(A.good);d.requirements[0].source="assumption";assert(A.validate(d).warnings.length>0);}],
 ["reject empty client request",()=>assert.throws(()=>A.makePrompt(" "))],
 ["parse JSON and fenced JSON",()=>{assert.deepEqual(A.parse(JSON.stringify(A.good)),A.good);assert.deepEqual(A.parse("```json\n"+JSON.stringify(A.good)+"\n```"),A.good);}],
 ["prompt preserves request and JSON contract",()=>{const p=A.makePrompt(A.request);assert(p.includes(A.request)&&p.includes("requirement_id")&&p.includes("assumption"));}]
];
for(const [name,run] of tests){run();console.log("PASS",name)}
console.log(tests.length+" tests passed");
