document.documentElement.classList.add('js');
function start(){
const src=document.querySelector('#pet-mimo svg');
const FACES={parado:['pe_olhos_parado','pe_boca_parado'],bravo:['pe_olhos_bravo','pe_boca_bravo','pe_efeito_raiva'],feliz:['pe_olhos_feliz','pe_boca_feliz','pe_efeito_brilho'],voando:['voa_olhos','voa_boca','voa_suor']};
const OFF=[].concat(...Object.values(FACES),['pe_olhos_parado_piscando','pe_olhos_bravo_piscando','pe_olhos_feliz_piscando','voa_olhos_piscando']);
// Cada arte é um clone do pet, congelado numa pose e num rosto
function arte(el,state,pad=30){
const s=src.cloneNode(true),$=i=>s.querySelector('[id="'+i+'"]'),fly=state==='voando';
s.removeAttribute('style');el.appendChild(s);
OFF.forEach(i=>{$(i).style.opacity=0});
FACES[state].forEach(i=>{const e=$(i);e.style.opacity=1;e.style.transform='scale(1)'});
$('em_pe').style.display=fly?'none':'';$('voando').style.display=fly?'':'none';
const g=$(fly?'voando':'em_pe'),b=g.getBBox(),t=(g.getAttribute('transform')||'').match(/-?[\d.]+/g)||[0,0];
s.setAttribute('viewBox',`${b.x+(+t[0]||0)-pad} ${b.y+(+t[1]||0)-pad} ${b.width+2*pad} ${b.height+2*pad}`)}
document.querySelectorAll('[data-arte]').forEach(el=>{try{arte(el,el.dataset.arte)}catch(e){console.error(e)}});
document.querySelectorAll('[data-fx]').forEach(b=>b.addEventListener('click',()=>window.PetMimo&&PetMimo[b.dataset.fx]()));
const t=document.querySelector('.trilho');t.innerHTML+=t.innerHTML;
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15});
document.querySelectorAll('.rev').forEach(e=>io.observe(e));
}
if(document.readyState==='loading')addEventListener('DOMContentLoaded',start);else start();
