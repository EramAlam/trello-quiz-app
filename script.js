const STORAGE_KEY='mini-trello-board-v1';
const defaultColumns=[
  {id:uid('col'),title:'To Do',cards:[{id:uid('c'),title:'Welcome — click to edit',desc:'Try dragging me',label:'blue'}]},
  {id:uid('col'),title:'In Progress',cards:[]},
  {id:uid('col'),title:'Done',cards:[]}
];
const LABELS=[
  {key:'none',name:'None',color:'#f3f4f6'},
  {key:'red',name:'High',color:'#ef4444'},
  {key:'orange',name:'Medium',color:'#f97316'},
  {key:'yellow',name:'Low',color:'#f59e0b'},
  {key:'green',name:'Feature',color:'#10b981'},
  {key:'blue',name:'Bug',color:'#3b82f6'},
  {key:'purple',name:'Research',color:'#8b5cf6'}
];
function uid(p='id'){return p+'-'+Math.random().toString(36).slice(2,9)}
let boardState=loadState();
let currentEdit={colId:null,cardId:null};
const boardEl=document.getElementById('board');
const modal=document.getElementById('modal');
const newColumnBtn=document.getElementById('newColumnBtn');
const themeToggle=document.getElementById('themeToggle');
const cardTitleInput=document.getElementById('cardTitleInput');
const cardDescInput=document.getElementById('cardDescInput');
const labelPicker=document.getElementById('labelPicker');
init();

function init(){
  renderLabelPicker();
  renderBoard();
  attachHandlers();
  const theme=localStorage.getItem('mini-trello-theme')||'light';
  setTheme(theme);
}
function saveState(){localStorage.setItem(STORAGE_KEY,JSON.stringify(boardState));}
function loadState(){
  try{const raw=localStorage.getItem(STORAGE_KEY);
    if(!raw)return{columns:defaultColumns};
    return JSON.parse(raw);
  }catch{ return{columns:defaultColumns};}
}

function renderBoard(){
  boardEl.innerHTML='';
  boardState.columns.forEach(col=>boardEl.appendChild(createColumn(col)));
}

function createColumn(col){
  const el=document.createElement('section');
  el.className='column';
  el.dataset.colId=col.id;
  const header=document.createElement('div');header.className='column-header';
  const title=document.createElement('input');
  title.value=col.title;title.addEventListener('blur',e=>{
    col.title=e.target.value.trim()||'Untitled';saveState();
  });
  const acts=document.createElement('div');acts.className='column-actions';
  const add=document.createElement('button');add.className='add-card';add.textContent='➕';
  add.title='Add card';add.onclick=()=>{
    addCard(col.id,{id:uid('c'),title:'New task',desc:'',label:'none'});renderBoard();
  };
  const rename=document.createElement('button');rename.className='add-card';rename.textContent='✏️';
  rename.title='Rename column';rename.onclick=()=>title.focus();
  const delCol=document.createElement('button');delCol.className='add-card';delCol.textContent='🗑';
  delCol.title='Delete column';
  delCol.onclick=()=>{
    if(confirm(`Delete column "${col.title}"?`)){
      boardState.columns=boardState.columns.filter(c=>c.id!==col.id);
      saveState();renderBoard();
    }
  };
  acts.append(add,rename,delCol);
  const titleWrap=document.createElement('div');titleWrap.className='column-title';titleWrap.appendChild(title);
  header.append(titleWrap,acts);
  const cardsWrap=document.createElement('div');cardsWrap.className='cards';cardsWrap.dataset.colId=col.id;
  col.cards.forEach(card=>cardsWrap.appendChild(createCard(col.id,card)));
  el.append(header,cardsWrap);
  return el;
}

function createCard(colId,card){
  const el=document.createElement('article');
  el.className='card';el.dataset.cardId=card.id;el.dataset.colId=colId;el.draggable=true;
  el.addEventListener('dragstart',ev=>{ev.dataTransfer.setData('text/plain',card.id);});
  el.addEventListener('drop',ev=>ev.preventDefault());
  el.onclick=()=>openModal(colId,card.id);
  const title=document.createElement('div');title.className='card-title';title.textContent=card.title;
  const row=document.createElement('div');row.className='card-row';
  const meta=document.createElement('div');
  if(card.label!=='none'){const lbl=LABELS.find(l=>l.key===card.label);const tag=document.createElement('span');
    tag.className='label';tag.textContent=lbl.name;tag.style.color=lbl.color;meta.appendChild(tag);}
  if(card.desc){const d=document.createElement('div');d.style.fontSize='13px';d.textContent=card.desc;meta.appendChild(d);}
  const del=document.createElement('button');del.className='btn';del.textContent='🗑';
  del.onclick=e=>{e.stopPropagation();if(confirm('Delete card?')){delCard(colId,card.id);saveState();renderBoard();}}
  row.append(meta,del);el.append(title,row);return el;
}

function addCard(colId,card){const col=boardState.columns.find(c=>c.id===colId);col.cards.push(card);saveState();}
function delCard(colId,cardId){const col=boardState.columns.find(c=>c.id===colId);col.cards=col.cards.filter(c=>c.id!==cardId);}

function renderLabelPicker(){
  labelPicker.innerHTML='';
  LABELS.forEach(l=>{
    const sw=document.createElement('div');
    sw.className='color-swatch';sw.style.background=l.color;sw.dataset.key=l.key;
    sw.onclick=()=>{document.querySelectorAll('.color-swatch').forEach(s=>s.classList.remove('selected'));
      sw.classList.add('selected');labelPicker.dataset.selected=l.key;}
    labelPicker.appendChild(sw);
  });
}

function openModal(colId,cardId){
  currentEdit={colId,cardId};
  const col=boardState.columns.find(c=>c.id===colId);
  const card=col.cards.find(c=>c.id===cardId);
  cardTitleInput.value=card.title;cardDescInput.value=card.desc||'';
  document.querySelectorAll('.color-swatch').forEach(s=>s.classList.remove('selected'));
  const pick=document.querySelector(`.color-swatch[data-key="${card.label||'none'}"]`);
  if(pick)pick.classList.add('selected');
  labelPicker.dataset.selected=card.label||'none';
  modal.classList.add('open');
}
function closeModal(){modal.classList.remove('open');currentEdit={colId:null,cardId:null};}

document.getElementById('saveModal').onclick=()=>{
  const {colId,cardId}=currentEdit;const col=boardState.columns.find(c=>c.id===colId);
  const card=col.cards.find(c=>c.id===cardId);
  card.title=cardTitleInput.value.trim()||'Untitled';
  card.desc=cardDescInput.value.trim();
  card.label=labelPicker.dataset.selected||'none';
  saveState();renderBoard();closeModal();
};
document.getElementById('cancelModal').onclick=closeModal;
document.getElementById('deleteCardBtn').onclick=()=>{
  const {colId,cardId}=currentEdit;if(confirm('Delete card?')){delCard(colId,cardId);saveState();renderBoard();closeModal();}
};
modal.onclick=e=>{if(e.target===modal)closeModal();};

function attachHandlers(){
  newColumnBtn.onclick=()=>{
    const name=prompt('Column name','New Column');if(!name)return;
    boardState.columns.push({id:uid('col'),title:name,cards:[]});saveState();renderBoard();
  };
  themeToggle.onclick=()=>{
    const dark=document.body.classList.toggle('dark');
    localStorage.setItem('mini-trello-theme',dark?'dark':'light');
  };
}
function setTheme(mode){document.body.classList.toggle('dark',mode==='dark');}