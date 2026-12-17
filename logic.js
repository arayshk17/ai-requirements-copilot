(function(root) {
  "use strict";
  const schema = {requirements:[{id:"R1",text:"...",source:"client|assumption"}],
    tests:[{id:"T1",requirement_id:"R1",scenario:"...",expected:"..."}],questions:["..."]};
  const request = "Нужен экран закупщика: показывать заявки к согласованию. Сумма свыше 100 000 ₸ требует согласования руководителя. Повторно согласованные заявки нельзя согласовывать снова.";
  const good = {
    requirements:[
      {id:"R1",text:"Показывать заявки к согласованию.",source:"client"},
      {id:"R2",text:"При сумме > 100 000 ₸ требуется согласование руководителя.",source:"client"},
      {id:"R3",text:"Блокировать повторное согласование уже согласованной заявки.",source:"client"}
    ],
    tests:[
      {id:"T1",requirement_id:"R1",scenario:"Открыть экран закупщика",expected:"Заявки к согласованию отображаются"},
      {id:"T2",requirement_id:"R2",scenario:"Сумма 100 001 ₸",expected:"Требуется согласование руководителя"},
      {id:"T3",requirement_id:"R2",scenario:"Сумма ровно 100 000 ₸",expected:"По указанному порогу дополнительное согласование не требуется"},
      {id:"T4",requirement_id:"R3",scenario:"Повторное согласование уже согласованной заявки",expected:"Повторное согласование заблокировано"}
    ],
    questions:["Какие статусы заявки нужно включать в экран?","Кто может согласовывать заявки до установленного порога?","Нужно ли учитывать НДС в сумме?"]
  };
  const bad = JSON.parse(JSON.stringify(good));
  bad.requirements[1].text = "При сумме от 100 000 ₸ требуется согласование руководителя.";
  bad.requirements.push({id:"R4",text:"Автоматически списывать деньги с банковского счёта.",source:"client"});
  bad.tests = bad.tests.filter(t=>t.id!=="T4");
  bad.tests.push({id:"T5",requirement_id:"R99",scenario:"Нажать Оплатить",expected:"Платёж отправлен"});
  function makePrompt(input) {
    if (typeof input !== "string" || !input.trim()) throw Error("Введите запрос клиента.");
    return "Ты — бизнес-аналитик. Преобразуй запрос клиента в требования и тест-кейсы. Не изобретай согласованные требования: неопределённости укажи в questions, предположения явно пометь source=assumption. Для каждой записи создай уникальный ID, для каждого требования — минимум один тест; проверь граничные и негативные сценарии. Не меняй числа, валюту и условия. Верни только JSON без Markdown по этой структуре: "+JSON.stringify(schema)+"\n\nЗапрос клиента:\n"+input.trim();
  }
  function parse(raw) {
    const cleaned=raw.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,"").replace(/\s*\x60\x60\x60$/,"");
    return JSON.parse(cleaned);
  }
  function validate(data) {
    const errors=[], warnings=[];
    const nonempty=x=>typeof x==="string"&&x.trim().length>0;
    const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
    if (!obj(data)) return {errors:["Ответ должен быть JSON-объектом."],warnings};
    for(const k of ["requirements","tests","questions"]) if(!Array.isArray(data[k])) errors.push("Поле "+k+" должно быть массивом.");
    if(errors.length) return {errors,warnings};
    if(!data.requirements.length) errors.push("Нет требований.");
    if(!data.tests.length) errors.push("Нет тест-кейсов.");
    const ids=new Set(), tids=new Set(), covered=new Set();
    for(const [i,r] of data.requirements.entries()) {
      if(!obj(r)||!nonempty(r.id)||!nonempty(r.text)||!["client","assumption"].includes(r.source)) {errors.push("Некорректное требование №"+(i+1)+": нужны id, text, source.");continue;}
      if(ids.has(r.id)) errors.push("Дублирующийся ID требования: "+r.id);
      ids.add(r.id);
      if(r.source==="assumption") warnings.push(r.id+": предположение нужно согласовать.");
    }
    for(const [i,t] of data.tests.entries()) {
      if(!obj(t)||!["id","requirement_id","scenario","expected"].every(k=>nonempty(t[k]))) {errors.push("Некорректный тест №"+(i+1)+": заполните все поля.");continue;}
      if(tids.has(t.id)) errors.push("Дублирующийся ID теста: "+t.id);
      tids.add(t.id);
      if(!ids.has(t.requirement_id)) errors.push(t.id+": ссылка на неизвестное требование "+t.requirement_id);
      else covered.add(t.requirement_id);
    }
    for(const id of ids) if(!covered.has(id)) errors.push(id+": отсутствует тест-кейс.");
    for(const q of data.questions) if(!nonempty(q)) errors.push("Вопросы должны быть непустыми строками.");
    if(!data.questions.length) warnings.push("Нет уточняющих вопросов — проверьте неоднозначности.");
    return {errors,warnings};
  }
  const api={request,good,bad,makePrompt,parse,validate};
  if(typeof module!=="undefined"&&module.exports) module.exports=api;
  else root.AnalystCopilot=api;
})(typeof window!=="undefined"?window:globalThis);
