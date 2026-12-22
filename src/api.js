export async function api(path,options={}){
 const token=localStorage.getItem('roam_token');
 const response=await fetch('/api'+path,{...options,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...options.headers},body:options.body===undefined?undefined:JSON.stringify(options.body)});
 if(response.status===204)return null;
 const result=await response.json().catch(()=>({message:'Cannot read the server response.'}));
 if(!response.ok)throw new Error(result.message||'Request failed.');
 return result;
}
