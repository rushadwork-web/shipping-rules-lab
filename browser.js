(() => {
 const form=document.querySelector('#quote-form'),result=document.querySelector('#quote-result'),button=document.querySelector('#calculate');
 const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(n/100);
 const line=(label,value)=>{const p=document.createElement('p');p.textContent=label+': '+value;return p;};
 let sequence=0;
 async function calculate(event){
  event?.preventDefault();if(!form.reportValidity())return;
  const token=++sequence;button.disabled=true;result.replaceChildren(line('Status','Calculating on the server…'));
  const subtotalText=form.elements.subtotal.value;
  const [whole,fraction='']=subtotalText.split('.');
  const subtotalPaise=Number(whole)*100+Number(fraction.padEnd(2,'0'));
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
  try {
   const response=await fetch('/api/shipping-quote',{method:'POST',headers:{'content-type':'application/json'},signal:controller.signal,body:JSON.stringify({subtotalPaise,weightGrams:Number(form.elements.weight.value),zone:form.elements.zone.value,payment:form.elements.payment.value})});
   const data=await response.json();if(!response.ok)throw Error(data.error||'The quote could not be calculated.');if(token!==sequence)return;
   const title=document.createElement('h2');title.textContent=data.eligible?money(data.totalPaise):'Payment unavailable';
   result.replaceChildren(title,line('Shipping',money(data.shippingPaise)),line('Payment fee',money(data.paymentFeePaise)));
   if(!data.eligible)result.append(line('Next step','Choose prepaid or a different delivery zone.'));
   const h=document.createElement('h3');h.textContent='Why this result';const list=document.createElement('ul');
   for(const item of data.trace){const li=document.createElement('li');li.textContent=item.message+(item.amountPaise?' ('+money(item.amountPaise)+')':'');list.append(li);}
   result.append(h,list,line('Policy',data.policyVersion));
  }catch(error){if(token===sequence)result.replaceChildren(line('Unable to calculate',error.name==='AbortError'?'The request timed out. Please try again.':error.message));}
  finally{clearTimeout(timer);if(token===sequence)button.disabled=false;}
 }
 form.addEventListener('submit',calculate);
 document.querySelectorAll('[data-preset]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.preset;form.elements.subtotal.value=id==='free'?'2500':'2000';form.elements.weight.value='500';form.elements.zone.value=id==='blocked'?'remote':'national';form.elements.payment.value=id==='blocked'?'cod':'prepaid';calculate();}));
})();
