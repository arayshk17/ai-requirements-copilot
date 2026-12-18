// Use built-in strict assertions; no external test dependencies.
const assert = require("node:assert/strict");
// Import the same reusable logic as the browser.
const A = require("./logic.js");
// Nine regression scenarios covering positive and negative paths.
const tests = [
 // The expected good fixture must produce no blocking structural errors.
 ["valid sample passes",()=>assert.deepEqual(A.validate(A.good).errors,[])],
 // Check the deliberate coverage gaps and nonexistent requirement references (three structural errors).
 ["broken sample detects uncovered and unknown requirements",()=>{const e=A.validate(A.bad).errors; assert.equal(e.length,3);assert(e.some(x=>x.includes("R3")));assert(e.some(x=>x.includes("R99")));}],
 // Reject an object missing the three required arrays.
 ["reject malformed structure",()=>assert(A.validate({}).errors.length===3)],
 // Clone fixture and duplicate a requirement ID to test uniqueness.
 ["reject duplicate requirement",()=>{const d=structuredClone(A.good);d.requirements.push(d.requirements[0]);assert(A.validate(d).errors.some(x=>x.includes("Дублирующийся")));}],
 // Remove a mandatory test field and expect failure.
 ["reject missing test fields",()=>{const d=structuredClone(A.good);d.tests[0].expected="";assert(A.validate(d).errors.length>0);}],
 // An assumption must produce an analyst-review warning.
 ["flag assumptions",()=>{const d=structuredClone(A.good);d.requirements[0].source="assumption";assert(A.validate(d).warnings.length>0);}],
 // Prompt generation rejects whitespace-only requests.
 ["reject empty client request",()=>assert.throws(()=>A.makePrompt(" "))],
 // Both plain JSON and Markdown-wrapped JSON should parse identically.
 ["parse JSON and fenced JSON",()=>{assert.deepEqual(A.parse(JSON.stringify(A.good)),A.good);assert.deepEqual(A.parse("```json\n"+JSON.stringify(A.good)+"\n```"),A.good);}],
 // The generated prompt must retain the request and structured response contract.
 ["prompt preserves request and JSON contract",()=>{const p=A.makePrompt(A.request);assert(p.includes(A.request)&&p.includes("requirement_id")&&p.includes("assumption"));}]
];
// Execute every test; assertion failure exits Node with a failure status.
for(const [name,run] of tests){run();console.log("PASS",name)}
// Print the measured test total after all assertions pass.
console.log(tests.length+" tests passed");
