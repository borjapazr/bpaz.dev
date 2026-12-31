/** Said once, when there is somebody to answer. */
const awake = 'awake';

/**
 * A page is seen before it answers: two seconds on a bad network, and six on a worse one. What is done in the meantime is
 * not lost: the last button that was pressed, or the question that was sent, is done again as soon as there is somebody to
 * answer, and whoever is writing finds the window open. Links do not need it: a browser knows what to do with them.
 *
 * It runs before anything is seen, so it is written as it travels.
 */
export const keepEarlyPresses = `(()=>{let last;const press=({target})=>{const button=target.closest('button');if(button)last=()=>button.click()},send=(event)=>{event.preventDefault();last=()=>event.target.requestSubmit()};addEventListener('click',press,true);addEventListener('submit',send,true);addEventListener('${awake}',()=>{removeEventListener('click',press,true);removeEventListener('submit',send,true);const field=document.activeElement;if(last)last();else if(field?.matches('input'))field.dispatchEvent(new FocusEvent('focusin',{bubbles:true}))},{once:true})})()`;

export function answerEarlyPresses(): void {
  dispatchEvent(new Event(awake));
}
