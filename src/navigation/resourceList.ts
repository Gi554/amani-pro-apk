import type {Resource} from '../api/proApi';

export const categories=[
  {value:'draft',label:'Brouillons'},
  {value:'published',label:'Publiées'},
  {value:'archived',label:'Archives'},
] as const;
export type Category=typeof categories[number]['value'];
const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr');
export function visibleResources(rows:Resource[],category:Category,query:string){
  const words=normalize(query).split(/\s+/).filter(Boolean);
  return rows.filter(row=>{
    if((!row.active?'archived':row.published?'published':'draft')!==category)return false;
    const text=normalize(row.title+' '+row.description);
    return words.every(word=>text.includes(word));
  });
}
