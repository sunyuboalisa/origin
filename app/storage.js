let connection
function database(){
 if(!connection) connection=new Promise((resolve,reject)=>{
   const req=indexedDB.open('para-project-files',1)
   req.onupgradeneeded=()=>{
     const store=req.result.createObjectStore('entries',{keyPath:['project','path']})
     store.createIndex('project','project')
   }
   req.onsuccess=()=>resolve(req.result)
   req.onerror=()=>reject(req.error)
 }).catch(e=>{connection=null;throw e})
 return connection
}

async function run(mode,action){
 const db=await database()
 return new Promise((resolve,reject)=>{
   const tx=db.transaction('entries',mode)
   const store=tx.objectStore('entries')
   let result
   tx.oncomplete=()=>resolve(result?.result)
   tx.onabort=()=>reject(tx.error||new Error('目录已变化，请刷新后重试'))
   try{result=action(store,tx)}catch(e){tx.abort();reject(e)}
 })
}

export function listFiles(id){
 return run('readonly',store=>store.index('project').getAll(id))
}
export function addFiles(project,parent,files){
 return run('readwrite',(store,tx)=>{
   function insert(){
     for(const {name,blob} of files){
       store.add({project,parent,path:parent+name+(blob?'':'/'),name,blob,created:Date.now()})
     }
   }
   if(!parent)return insert()
   const folder=store.getKey([project,parent])
   folder.onsuccess=()=>folder.result?insert():tx.abort()
 })
}
export function removeFile(item){
 return run('readwrite',(store,tx)=>{
   const key=[item.project,item.path]
   if(item.blob)return store.delete(key)
   const keys=store.index('project').getAllKeys(item.project)
   keys.onsuccess=()=>{
     if(keys.result.some(([,path])=>path!==item.path&&path.startsWith(item.path)))tx.abort()
     else store.delete(key)
   }
 })
}
export async function canRemoveProjects(items){
 try{
   for(const x of items){
     if(x.type===3&&(await listFiles(x.id)).length){
       alert('项目「'+x.title+'」中有本地文件或文件夹。请先备份并移除这些内容，再删除项目。')
       return false
     }
   }
   return true
 }catch{alert('无法检查项目文件，未删除项目。');return false}
}
