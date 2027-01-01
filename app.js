const uploadZone=document.querySelector("#uploadZone");
const imageInput=document.querySelector("#imageInput");
const uploadEmpty=document.querySelector("#uploadEmpty");
const sourcePreview=document.querySelector("#sourcePreview");
const removeImage=document.querySelector("#removeImage");
const generateButton=document.querySelector("#generateButton");
const downloadButton=document.querySelector("#downloadButton");
const canvas=document.querySelector("#previewCanvas");
const canvasWrap=document.querySelector("#canvasWrap");
const canvasPlaceholder=document.querySelector("#canvasPlaceholder");
const resultVideo=document.querySelector("#resultVideo");
const renderProgress=document.querySelector("#renderProgress");
const progressText=document.querySelector("#progressText");
const statusBadge=document.querySelector("#statusBadge");
const ctx=canvas.getContext("2d");
let sourceImage=null,sourceUrl=null,resultUrl=null;

function setRatio(ratio){
  const dimensions={"16:9":[1280,720],"1:1":[720,720],"9:16":[720,1280]};
  const [width,height]=dimensions[ratio];
  canvas.width=width;canvas.height=height;
  canvasWrap.style.aspectRatio=`${width} / ${height}`;
  drawImagePreview();
}
function loadFile(file){
  if(!file||!file.type.startsWith("image/"))return;
  if(file.size>20*1024*1024){alert("กรุณาเลือกภาพที่มีขนาดไม่เกิน 20 MB");return}
  if(sourceUrl)URL.revokeObjectURL(sourceUrl);
  sourceUrl=URL.createObjectURL(file);
  const image=new Image();
  image.onload=()=>{
    sourceImage=image;sourcePreview.src=sourceUrl;sourcePreview.hidden=false;
    uploadEmpty.hidden=true;removeImage.hidden=false;
    generateButton.disabled=false;canvasPlaceholder.hidden=true;
    drawImagePreview();
  };
  image.src=sourceUrl;
}
function drawImagePreview(progress=0){
  if(!sourceImage){ctx.clearRect(0,0,canvas.width,canvas.height);return}
  drawMotionFrame(progress*progress*(3-2*progress),document.querySelector("#motionSelect").value);
}
function drawMotionFrame(progress,motion){
  ctx.fillStyle="#090a0f";ctx.fillRect(0,0,canvas.width,canvas.height);
  let extra=0,offsetX=0,offsetY=0;
  if(motion==="zoom-in")extra=progress*.14;
  if(motion==="zoom-out")extra=(1-progress)*.14;
  if(motion==="pan-right")offsetX=(progress-.5)*canvas.width*.08;
  if(motion==="pan-left")offsetX=(.5-progress)*canvas.width*.08;
  if(motion==="float")offsetY=Math.sin(progress*Math.PI*2)*canvas.height*.018;
  const scale=Math.max(canvas.width/sourceImage.width,canvas.height/sourceImage.height)*(1+extra);
  const width=sourceImage.width*scale,height=sourceImage.height*scale;
  ctx.drawImage(sourceImage,(canvas.width-width)/2+offsetX,(canvas.height-height)/2+offsetY,width,height);
  const vignette=ctx.createRadialGradient(canvas.width/2,canvas.height/2,canvas.height*.25,canvas.width/2,canvas.height/2,canvas.height*.75);
  vignette.addColorStop(0,"rgba(0,0,0,0)");vignette.addColorStop(1,"rgba(0,0,0,.18)");
  ctx.fillStyle=vignette;ctx.fillRect(0,0,canvas.width,canvas.height);
}
async function renderVideo(){
  if(!sourceImage)return;
  const duration=Number(document.querySelector("#durationSelect").value);
  const motion=document.querySelector("#motionSelect").value;
  const mimeTypes=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"];
  const mimeType=mimeTypes.find(type=>MediaRecorder.isTypeSupported(type));
  if(!mimeType){alert("เบราว์เซอร์นี้ไม่รองรับการบันทึกวิดีโอในเครื่อง");return}
  generateButton.disabled=true;downloadButton.disabled=true;resultVideo.hidden=true;canvas.hidden=false;
  canvasPlaceholder.hidden=true;renderProgress.hidden=false;
  statusBadge.textContent="Rendering";statusBadge.className="status rendering";
  const stream=canvas.captureStream(30);
  const recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:8_000_000});
  const chunks=[];
  recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)};
  recorder.onstop=()=>{
    const blob=new Blob(chunks,{type:mimeType});
    if(resultUrl)URL.revokeObjectURL(resultUrl);
    resultUrl=URL.createObjectURL(blob);resultVideo.src=resultUrl;
    canvas.hidden=true;resultVideo.hidden=false;renderProgress.hidden=true;
    statusBadge.textContent="Complete";statusBadge.className="status complete";
    generateButton.disabled=false;downloadButton.disabled=false;
    stream.getTracks().forEach(track=>track.stop());
  };
  recorder.start();
  const frameCount=duration*30;
  for(let frame=0;frame<frameCount;frame++){
    const progress=frame/(frameCount-1);
    drawMotionFrame(progress,motion);
    progressText.textContent=`Rendering ${Math.round(progress*100)}%`;
    await new Promise(resolve=>setTimeout(resolve,1000/30));
  }
  recorder.stop();
}
function resetProject(){
  if(sourceUrl)URL.revokeObjectURL(sourceUrl);if(resultUrl)URL.revokeObjectURL(resultUrl);
  sourceUrl=null;resultUrl=null;sourceImage=null;
  sourcePreview.removeAttribute("src");sourcePreview.hidden=true;
  uploadEmpty.hidden=false;removeImage.hidden=true;
  generateButton.disabled=true;downloadButton.disabled=true;
  resultVideo.removeAttribute("src");resultVideo.hidden=true;
  canvas.hidden=false;canvasPlaceholder.hidden=false;renderProgress.hidden=true;
  document.querySelector("#promptInput").value="";
  statusBadge.textContent="Ready";statusBadge.className="status";
  ctx.clearRect(0,0,canvas.width,canvas.height);imageInput.value="";
}
uploadZone.addEventListener("click",event=>{if(!event.target.closest(".remove-image"))imageInput.click()});
imageInput.addEventListener("change",event=>loadFile(event.target.files[0]));
["dragenter","dragover"].forEach(name=>uploadZone.addEventListener(name,event=>{event.preventDefault();uploadZone.classList.add("dragging")}));
["dragleave","drop"].forEach(name=>uploadZone.addEventListener(name,event=>{event.preventDefault();uploadZone.classList.remove("dragging")}));
uploadZone.addEventListener("drop",event=>loadFile(event.dataTransfer.files[0]));
removeImage.addEventListener("click",event=>{event.stopPropagation();resetProject()});
generateButton.addEventListener("click",renderVideo);
downloadButton.addEventListener("click",()=>{if(!resultUrl)return;const anchor=document.createElement("a");anchor.href=resultUrl;anchor.download="framemotion-video.webm";anchor.click()});
document.querySelector("#newProjectButton").addEventListener("click",resetProject);
document.querySelector("#themeButton").addEventListener("click",()=>document.body.classList.toggle("light"));
document.querySelector("#motionSelect").addEventListener("change",()=>drawImagePreview());
document.querySelectorAll('input[name="ratio"]').forEach(input=>input.addEventListener("change",event=>setRatio(event.target.value)));
