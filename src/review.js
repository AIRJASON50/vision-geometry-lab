import {cues} from './memory.js'
// Recall from a fresh example, then reveal the worked answer. These items
// use their own givens, independent from the editable experiment defaults.
const prompts={
 camera:['合焦时镜后的光束在 48 mm 会合。芯片再后移 10 mm，收小光圈会改变什么？','光束会合位置不变。离焦截面变小，进光量也变少。这里忽略衍射。'],
 pixel:['一个红滤片单元读到 200，怎么得到这个位置的绿色和蓝色？','红格没有直接测到这两个通道。常规 Bayer 相机从邻近绿格、蓝格估计，细纹处可能出错。'],
 1:['把相机坐标 (20, 10, 200) mm 改成 (60, 30, 600) mm，像素往哪走？','不动。X/Z 都是 0.1，Y/Z 都是 0.05。相机参数不变时，投影相同。'],
 2:['横向焦距 400 px，主点在 300 px，点的 X/Z = ¼。像点在哪？只把焦距加倍呢？','300 + 400 × ¼ = 400 px。焦距加倍后是 500 px。成倍变化的是相对主点的距离。'],
 3:['房子边缘拍弯了，穿过画面中心的线却笔直。镜头一定没畸变吗？','不能排除。以画面中心为畸变中心时，纯径向位移沿半径发生，穿过中心的直线仍然直。去看离轴直线。'],
 optics2:['768 列的图像缩成 384 列，原来主点横坐标 383.5。像素中心取整数，新主点是多少？','(383.5 + 0.5) × 0.5 − 0.5 = 191.5。焦距减半，完整画幅的理想视场不变。'],
 extrinsic:['相机朝向与世界轴一致。世界点换到相机系时，横坐标一律减 20 mm。光心在世界哪里？','光心在世界 X = +20 mm。把光心代入变换，输出应是相机原点。'],
 4:['水平校正双目，焦距 600 px，基线 50 mm，左右同名点列坐标 310 和 270。深度多少？','视差为 40 px。Z = 600 × 50 ÷ 40 = 750 mm。若把 40 错认成 41，结果约 732 mm。'],
 epipolar:['右图同一条极线上有三条相同的白纹。可以选离左图列坐标最近的吗？','极线只规定方向，没有规定沿线位置。最近的一条对应最小视差，不保证身份相同。需要更多纹理、第三视角或时序。'],
 5:['桌上杯子在世界轨迹里移动，但投回原机位总对。该再找哪种证据？','看没有用于估计头姿的固定桌角或另一台已标定相机。放置和回投共用错误位姿时，两次误差可能抵消。'],
 rig:['头显看到方柱往上走，手腕镜头里的方柱没动，矛盾吗？','不矛盾。手和方柱可能一起抬起。看固定桌面相对方柱的变化，再判断是否真的静止。'],
 what:['正对相机的平板已知宽度，但焦距和距离都未知。仅量到像素宽度能分别求出两者吗？','不能。像素宽度等于实际宽度乘 f/Z。同时把焦距和深度加倍，测量值相同。'],
 tri:['三条视线互相错开，怎样检验一个候选点是否达到无权垂距平方和的最小值？','从点向每条视线作垂线。指向垂足的向量和为零时达到最小值。平行视线可能有多个最小解。'],
 calib:['拍了 50 张棋盘格，每张都正对镜头，只改变距离。估焦距还缺什么？','改变板子的倾斜方向，打破焦距和距离的比例歧义。全正视的张数再多，也没有新的倾斜约束。'],
 cloud:['左眼看见的桌角，右眼正好被杯子挡住。匹配器仍给出视差，如何看待？','这是推测。左右图没有该点的有效对应，换视角或移开遮挡后再核验。'],
 pnp:['物体上六个标记全在一根直线上，哪种转动看不出来？','绕标记所在直线自转，六个点都不动。增加离开这条线的已知点。'],
 contour:['只看见一段很长的直边，两端被挡。物体往哪个方向移动最难从边缘看出来？','沿边方向。换一个能看见端点或不同方向边缘的机位。'],
 handeye:['已知相机安装旋转。机械臂只绕竖直轴转，为什么继续平移也难求安装高度？','纯平移不改变这个偏移对运动的贡献。沿转轴的向量旋转前后相同，做差后消失。需要绕另一根轴旋转。'],
 clockfit:['手以 0.5 m/s 匀速前进。手部记录晚 20 ms，与哪种固定偏移混淆？','落后 10 mm。停下、加速或反向，延迟造成的位移会变，固定偏移不变。'],
 9:['三张图各观测同九个点。改一个点，和只转中间的相机，分别影响多少组投影？','改一点影响三帧的 3 组。只转中帧影响这一帧的 9 组。BA 同时调整二者，比较所有残差。'],
 scale:['整个场景和相机间距都放大 30%，哪些像素会跑掉？','理想针孔投影都不变。若实测相机间距固定，则不能一起缩放，比例歧义被打破。'],
 valley:['投影误差已经为零，怎么快速试出还有没有别的解？','沿怀疑的方向改变参数，同时让其他量重新拟合。比如同时放大焦距和正对平面的深度，看看画面是否不变。'],
 6:['腕机里指尖一直对齐，头显里却整只手平移。优先检查什么？','检查手腕与世界的配准、头显位姿和时间同步。腕机和手一起移动时，腕机视图可能不变。'],
 emf:['接收器位置已经准确，指套被压缩 3 mm 后，触点还能照原来算吗？','需要修正接收器到实际表面的偏移。表面变化没有反映在接收器的刚体位姿里。'],
 7:['同一段运动，向右时穿入，向左时悬空。什么假设值得先验证？','检查时序。共同的采样延迟在速度反向时产生相反位置偏差。再用停顿段区分固定平移。'],
 rolling:['一根直杆水平移动，照片里上端和下端偏移不同。把整张图平移一次能修好吗？','不能。先检查逐行曝光，按行和运动建模。整帧平移不会改变两端的相对位置。'],
 8:['薄片正对双目。两眼焦距和薄片深度都高估 2%，两幅轮廓全对。原深度 500 mm，接触能差多少？','薄片被放到 510 mm，指尖若仍在 500 mm，间隙就是 10 mm。相同比例保住了两眼的 f/Z。'],
 symmetry:['对称圆柱几何不变，唯一色块被手挡住。再加一台同样看不到色块的相机能保证解出自转吗？','不能。要找能改变观测的证据，例如露出色块的时刻、端面划痕，或者独立确认的无滑移接触。'],
 verify:['每次都少算 5 mm，做 100 次再平均会准确吗？','平均能减小独立随机噪声。共同的 5 mm 偏差会保留。用另一把已知长度的尺，在不同距离复测。']
}
const $=id=>document.getElementById(id)
const key='vision-geometry.practice.v1',day=86400000
const intervals=[1,3,7,14,30]
let memory={},saved=true
try{memory=JSON.parse(localStorage.getItem(key))||{}}catch{saved=false}
function save(){try{localStorage.setItem(key,JSON.stringify(memory))}catch{saved=false}}
export function review(keys,jump,here,pause){
 const dialog=$('recall')
 const status=()=>{const count=keys.filter(id=>memory[id]?.due<=Date.now()).length
 $('reviewBtn').textContent=count?'复习 '+count:'自测'}
 const time=()=>Date.now()
 let queue=[],id,done=0
 function present(){
   status();id=queue[0]
   $('cardTitle').textContent=id?'先想答案 · '+(done+1)+' / '+(queue.length+done):'本组练习已完成'
   $('fact').hidden=$('grade').hidden=true
   $('reveal').hidden=!id;$('more').hidden=!!id
   $('stat').textContent=saved?'只保存在这台设备 · 记住后依次隔 1、3、7、14、30 天复习':'浏览器未提供本地存储，本次练习只在页面内保留'
   $('prompt').textContent=id?prompts[id][0]:'共练了 '+done+' 题。没想起来的题会优先出现在下次复习里。'
   if(id){
    $('derivation').textContent=prompts[id][1]
    $('cue').textContent=cues[id]
    $('later').textContent='记住了 · '+intervals[Math.min(memory[id]?.level||0,4)]+' 天后'
   }
 }
 function start(force=false){
  const items=keys.slice()
  const due=items.filter(k=>memory[k]?.due<=time()).sort((a,b)=>memory[a].due-memory[b].due)
  const next=items.filter(k=>!memory[k])
  const mixed=[...new Set([here(),'4','tri','9','8',...items])]
  const recent=items.filter(k=>memory[k]&&memory[k].due>time()).sort((a,b)=>memory[a].due-memory[b].due)
  const bag=force?new Set(queue):new Set()
  queue=[...new Set([...(force?[]:due),...mixed.filter(k=>next.includes(k)),...recent,...due])].filter(k=>!bag.has(k)).slice(0,5)
  done=0;present()
 }
 function grade(good){
  if(!id)return
  const level=good?Math.min(5,(memory[id]?.level||0)+1):0
  memory[id]={level,due:time()+(good?intervals[level-1]*day:0)}
  save();done++;queue.shift();present()
 }
 $('reviewBtn').onclick=()=>{pause();start();dialog.showModal()}
 $('reveal').onclick=()=>{$('fact').hidden=$('grade').hidden=false;$('reveal').hidden=true;$('again').focus()}
 $('again').onclick=()=>grade(false);$('later').onclick=()=>grade(true)
 $('showLesson').onclick=()=>{dialog.close();jump(id)}
 $('finishRecall').onclick=()=>dialog.close()
 $('more').onclick=()=>start(true)
 status()
}
