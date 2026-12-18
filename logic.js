// Isolate the reusable business logic and expose the same API in browsers and Node.js.
(function(root) {
  "use strict";
  // Define the response contract: requirements, linked tests, and open clarification questions.
  const schema = {requirements:[{id:"R1",text:"...",source:"client|assumption"}],
    tests:[{id:"T1",requirement_id:"R1",scenario:"...",expected:"..."}],questions:["..."]};
  // Synthetic procurement request. The threshold is strictly greater than 100,000 KZT.
  const request = "Нужен экран закупщика: показывать заявки к согласованию. Сумма свыше 100 000 ₸ требует согласования руководителя. Повторно согласованные заявки нельзя согласовывать снова.";
  // Manually authored valid fixture: the requirements preserve the client text and test the boundary and repeat action.
  const good = {
    // Each unique requirement has an ID, description and source: client or assumption.
    requirements:[
      {id:"R1",text:"Показывать заявки к согласованию.",source:"client"},
      {id:"R2",text:"При сумме > 100 000 ₸ требуется согласование руководителя.",source:"client"},
      {id:"R3",text:"Блокировать повторное согласование уже согласованной заявки.",source:"client"}
    ],
    // Each test links to an existing requirement ID, states the scenario and expected outcome.
    tests:[
      {id:"T1",requirement_id:"R1",scenario:"Открыть экран закупщика",expected:"Заявки к согласованию отображаются"},
      {id:"T2",requirement_id:"R2",scenario:"Сумма 100 001 ₸",expected:"Требуется согласование руководителя"},
      {id:"T3",requirement_id:"R2",scenario:"Сумма ровно 100 000 ₸",expected:"По указанному порогу дополнительное согласование не требуется"},
      {id:"T4",requirement_id:"R3",scenario:"Повторное согласование уже согласованной заявки",expected:"Повторное согласование заблокировано"}
    ],
    // Record unresolved issues rather than inventing a business rule.
    questions:["Какие статусы заявки нужно включать в экран?","Кто может согласовывать заявки до установленного порога?","Нужно ли учитывать НДС в сумме?"]
  };
  // Clone the valid fixture so deliberate modifications cannot mutate the reference sample.
  const bad = JSON.parse(JSON.stringify(good));
  // Semantic trap: change strictly greater-than to greater-than-or-equal. Manual review is required.
  bad.requirements[1].text = "При сумме от 100 000 ₸ требуется согласование руководителя.";
  // Semantic trap: invented payment behavior marked as a client requirement. Manual review should flag it.
  bad.requirements.push({id:"R4",text:"Автоматически списывать деньги с банковского счёта.",source:"client"});
  // Remove coverage for R3; the structural validator should detect the missing test.
  bad.tests = bad.tests.filter(t=>t.id!=="T4");
  // Introduce an invalid requirement reference R99, detectable automatically.
  bad.tests.push({id:"T5",requirement_id:"R99",scenario:"Нажать Оплатить",expected:"Платёж отправлен"});
  // Construct a reusable prompt for a manual LLM call. This function makes no external request.
  function makePrompt(input) {
    // Reject empty or non-string input before generating the prompt.
    if (typeof input !== "string" || !input.trim()) throw Error("Введите запрос клиента.");
    // Preserve the original request, require JSON only, unique IDs, traceable source and boundary/negative tests.
    return "Ты — бизнес-аналитик. Преобразуй запрос клиента в требования и тест-кейсы. Не изобретай согласованные требования: неопределённости укажи в questions, предположения явно пометь source=assumption. Для каждой записи создай уникальный ID, для каждого требования — минимум один тест; проверь граничные и негативные сценарии. Не меняй числа, валюту и условия. Верни только JSON без Markdown по этой структуре: "+JSON.stringify(schema)+"\n\nЗапрос клиента:\n"+input.trim();
  }
  // Accept plain JSON or common fenced JSON copied from chat; JSON.parse rejects malformed output.
  function parse(raw) {
    // Trim surrounding whitespace and strip only the optional leading and trailing Markdown code fences.
    const cleaned=raw.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,"").replace(/\s*\x60\x60\x60$/,"");
    return JSON.parse(cleaned);
  }
  // Validate structural integrity and traceability; this does not prove semantic correctness.
  function validate(data) {
    // Keep errors (blocking) separate from warnings (requiring analyst judgement).
    const errors=[], warnings=[];
    // Shared primitive checks: mandatory strings must be nonblank; records must be plain objects.
    const nonempty=x=>typeof x==="string"&&x.trim().length>0;
    const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
    // Require a top-level object before reading the expected arrays.
    if (!obj(data)) return {errors:["Ответ должен быть JSON-объектом."],warnings};
    // Check all contract arrays; exit early if iteration would be unsafe.
    for(const k of ["requirements","tests","questions"]) if(!Array.isArray(data[k])) errors.push("Поле "+k+" должно быть массивом.");
    if(errors.length) return {errors,warnings};
    // An empty requirements or tests array cannot support an actionable delivery.
    if(!data.requirements.length) errors.push("Нет требований.");
    if(!data.tests.length) errors.push("Нет тест-кейсов.");
    // Track valid requirement IDs, test IDs and the requirement coverage set independently.
    const ids=new Set(), tids=new Set(), covered=new Set();
    // For each requirement validate required fields, permitted source and ID uniqueness.
    for(const [i,r] of data.requirements.entries()) {
      // Skip malformed requirements rather than introducing invalid keys into the coverage set.
      if(!obj(r)||!nonempty(r.id)||!nonempty(r.text)||!["client","assumption"].includes(r.source)) {errors.push("Некорректное требование №"+(i+1)+": нужны id, text, source.");continue;}
      // Flag duplicate requirement IDs; unambiguous links are essential for traceability.
      if(ids.has(r.id)) errors.push("Дублирующийся ID требования: "+r.id);
      ids.add(r.id);
      // Assumptions are not confirmed client requirements; record a warning for approval.
      if(r.source==="assumption") warnings.push(r.id+": предположение нужно согласовать.");
    }
    // Inspect every test: require ID, linked requirement, scenario and expected outcome.
    for(const [i,t] of data.tests.entries()) {
      // Report invalid fields and continue to the next test.
      if(!obj(t)||!["id","requirement_id","scenario","expected"].every(k=>nonempty(t[k]))) {errors.push("Некорректный тест №"+(i+1)+": заполните все поля.");continue;}
      // Track duplicate test IDs separately from requirements.
      if(tids.has(t.id)) errors.push("Дублирующийся ID теста: "+t.id);
      tids.add(t.id);
      // Reject unknown requirement links. Valid links add coverage to the referenced requirement.
      if(!ids.has(t.requirement_id)) errors.push(t.id+": ссылка на неизвестное требование "+t.requirement_id);
      else covered.add(t.requirement_id);
    }
    // Find requirements without any linked structurally valid test case.
    for(const id of ids) if(!covered.has(id)) errors.push(id+": отсутствует тест-кейс.");
    // Validate clarification questions; warn if no questions were asked.
    for(const q of data.questions) if(!nonempty(q)) errors.push("Вопросы должны быть непустыми строками.");
    if(!data.questions.length) warnings.push("Нет уточняющих вопросов — проверьте неоднозначности.");
    // Return structured issues; the browser controls its final export gate.
    return {errors,warnings};
  }
  // Share pure logic and fixtures with the browser UI and the automated Node.js tests.
  const api={request,good,bad,makePrompt,parse,validate};
  // Export using CommonJS in Node.js; otherwise register the browser API.
  if(typeof module!=="undefined"&&module.exports) module.exports=api;
  else root.AnalystCopilot=api;
})(typeof window!=="undefined"?window:globalThis);
