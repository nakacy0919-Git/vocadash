// Only remove pale background connected to the outside of each portrait.
// Enclosed whites (eyes, clothing, fur) are preserved.
export function removePortraitBackdrop(data,w,h){
 const n=w*h,seen=new Uint8Array(n),queue=new Int32Array(n);let tail=0,head=0;
 const pale=i=>{const p=i*4,r=data[p],g=data[p+1],b=data[p+2];return data[p+3]===0||(r>=224&&g>=218&&b>=190&&r-g<=32&&g-b<=45&&Math.max(r,g,b)-Math.min(r,g,b)<=65);};
 const add=i=>{if(i<0||i>=n||seen[i]||!pale(i))return;seen[i]=1;queue[tail++]=i;};
 for(let x=0;x<w;x++){add(x);add((h-1)*w+x);}
 for(let y=0;y<h;y++){add(y*w);add(y*w+w-1);}
 while(head<tail){const i=queue[head++],x=i%w;data[i*4+3]=0;if(x>0)add(i-1);if(x<w-1)add(i+1);add(i-w);add(i+w);}
 return data;
}
