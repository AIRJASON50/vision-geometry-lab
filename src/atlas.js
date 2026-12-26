// Curated observations, not a live leaderboard. Keep protocol, scope and
// provenance next to the claim. Source links are opened only on request.
const papers={
 lens:['Lens2Zernike','2026 · 预印本','2603.04999','从一张模糊照片反推光学像差参数，再解释光点如何扩散。镜头像差和焦面放错都可能模糊，单张照片不能保证分清两者。'],
 raw:['SegDem','2026 · 预印本','2608.07916','用分割学到的区域边界帮助 RAW 补色，减少边缘串色。若细条纹在采样时已被平均，算法只能推测原图。'],
 mono:['MoGe-2','2025 · 单目几何','2507.02546','单张照片可以预测带米制尺度的点图。比例来自训练中学到的场景知识，换到尺寸异常的物体时要用实测长度核验。'],
 geo:['GeoCalib','2024 · 标定','2409.06704','先从图像估计方向场，再用相机几何约束焦距、畸变与重力方向。直线稀少或方向线索互相矛盾时，仍需另外验证。'],
 calib:['CalibAnyView','2026 · 预印本','2605.14615','让不同画面互相提供线索，再联合估计共享内参和各帧重力方向。裁剪、换镜头或变焦后，要先检查内参还能否共享。'],
 stereo:['FoundationStereo','2025 · 双目','2501.09898','在大规模合成双目图上训练匹配器，再利用单图特征帮助处理陌生场景。模型给出视差后，换算毫米仍要知道焦距和基线。'],
 fast:['Fast-FoundationStereo','2026 · CVPR','2512.11130','用蒸馏、网络结构搜索和剪枝加速匹配。作者报告比 FoundationStereo 快十倍以上，零样本精度接近。延迟比较须固定硬件、分辨率和迭代次数。'],
 eth:['ETH3D 双目榜','2026.12.26 · 榜单快照','https://www.eth3d.net/low_res_two_view','低分辨率双目测试集，稠密输出，只评两眼都可见的像素。Bad 1.0 统计视差误差超过 1 px 的比例。查阅时 Stereo Range Fusion 以 0.10% 列首位。这个指标不评遮挡区域，也不直接给出毫米误差。'],
 vggt:['VGGT','2025 · 多视角','2503.11651','一个网络同时估计相机参数、深度、点图和点轨迹。比较不同方法时要核对是否事先给了相机位姿，以及评测是否先对齐了尺度。'],
 amb:['AMB3R','2026 · CVPR','2511.20343','用稀疏体素汇集多视角信息，输出米制三维场景。可用作几何初值。要验证绝对尺度，要另外量一段未参与建模的长度。'],
 tri:['Multi-View 3D Point Tracking','2025 · 多视角跟踪','2508.21060','已知相机位姿，配合传感器或估计的深度，把跨视角特征放进同一片点云后跟踪。这个设定多给了位姿和深度，不能和仅给 RGB 的问题直接比误差。'],
 pose:['FoundationPose','2024 · 物体位姿','2312.08344','利用物体模型或多张参考图估计新物体的位姿。把多个候选渲染回原相机，精修后评分。若两个方向渲染相同，仍需额外线索。'],
 bop:['BOP Challenge 2024','2025 · 评测报告','2504.02812','BOP-Classic-Core 的未见物体、有模型定位赛道，FreeZeV2.1 是 2024 年最佳。榜单另列只给参考视频的设定，还要区分已知物体身份的定位和同时辨认身份的检测。'],
 sym:['X-Net','2026.12 · 预印本','2612.05910','用一组可能的物体掩码和表面对应关系表达多解。作者在 BOP-Distrib 的 T-LESS 逐图标注协议下报告，单解版本在 RGB 方法中排名第一。不能据此断定被挡住的那一面朝向已知。'],
 ba:['Parallel Rigidity Matters for Bundle Adjustment','2026 · 几何求解','https://www.merl.com/publications/docs/TR2026-053.pdf','相机和观测点能连成一张图，某些局部仍可能各自缩放。论文检查哪些点被哪些相机共同观测。优化之前先问，约束能否把各部分的比例固定在一起。'],
 time:['SyncHeC','2026.11 · 预印本','2611.02999','把连续时间的机器人运动、渲染轮廓和深度放在一起，联合估计相机安装关系和时间差。用加减速或换向，才容易分开恒定的安装偏差和延迟。'],
 rs:['Rolling Shutter Camera Self-Calibration','2026 · 预印本','2608.01509','为每一行建模拍摄时刻，用一段图像联合估计相机内参与读出时间比例。画面没有相对运动时，行间时间差缺少可见证据。'],
 scale:['H-MoGe','2026.12 · 预印本','2612.03132','用人体网格提供尺度线索。作者在六个评测来源上报告平均绝对相对误差从 MoGe-3 的 0.1863 降至 0.1308。人体形状也是估计值，画面只有手时不能照搬这个结果。'],
 hand:['EgoWrist','2026.12 · 预印本','2612.22525','把同步头部和双腕 RGB、相机安装关系与手姿估计结合，预测接触区域。作者在 EgoWristReal 上报告接触 F1 和 AP 优于文中对照。该数据用多视角拟合裸手标注，不能直接证明接触力或毫米级间隙准确。']
}
// Each entry names a computable relationship, a counterexample and a route
// to the next discriminating observation. Formulae are local to each model.
const topics={
 camera:['薄透镜　1/f = 1/物距 + 1/像距','光圈缩小，失焦斑和进光量一起减小。','光圈 光心 合焦 失焦 镜头 快门 焦面 光斑','lens','pixel 3'],
 pixel:['一格的读数 ∝ 面积和曝光时间内收到的光能','过曝后两个亮度都读成 255，细条纹也可能平均成灰。','CMOS Bayer RAW ADC 采样 数字 图像 像素 颜色 曝光','raw','camera 1'],
 1:['视线方向 ∝ ((u−cx)/fx, (v−cy)/fy, 1)','相机已标定，单个点的像素仍缺沿线距离。','反投影 光线 单眼 单目 深度 Z','mono','2 4 scale'],
 2:['u = cx + fx X/Z','光轴上的点只给主点，换焦距也不动。','K 内参 放大 焦距 主点 FOV 视场 相似三角形','geo','optics2 calib'],
 3:['光速随介质改变，斜入射时波前转向','放大率随视场变化，离轴直线才可能弯曲。','折射 玻璃 畸变 波前 桶形 枕形 斯涅尔 光速','geo lens','camera optics2 calib'],
 optics2:['缩放前先裁 L 列　cx′ = s(cx − L + ½) − ½','像素中心取整数。纯缩放保留视场，裁剪会缩窄视场。','缩放 焦距 裁切 分辨率 半像素 K resize','calib','2 3'],
 extrinsic:['相机坐标 = R × 世界坐标 + t','沿用此方向的变换，世界中的光心是 −Rᵀt。','外参 SE3 坐标系 变换 6DoF 平移 旋转 光心','vggt','5 handeye'],
 4:['校正双目　d = u左 − u右　Z = fB/d','同一行可能有两个相同图案。零基线时两眼不给深度。','双目 视差 stereo 基线 深度 距离 SOTA','eth stereo fast','epipolar tri verify'],
 epipolar:['左像素对应的视线，在右图投成极线','极线把搜索缩到一条线上，线上仍会认错点。','E F 基础矩阵 本质矩阵 对极几何 匹配 校正','stereo','4 tri'],
 5:['世界点 = 相机位姿 × 相机系点','先用错误头姿放置，再用相同头姿回投，两次误差抵消。','头显 外参 世界系 漂移 SLAM','amb vggt','extrinsic verify'],
 rig:['世界中的运动 ≠ 相对镜头的运动','物体随手走，腕机中的位置可以不变。比较固定桌角。','手眼 手背 多机位 第一视角 腕部 头部 抓取','hand tri','tri emf'],
 what:['改变一个未知量，检查是否能由另一个量抵消','两个观测若只约束同一比例，就仍缺一个独立条件。','可观测性 秩 零空间 标定 约束 自由度','ba mono','scale valley'],
 tri:['三角化　最小化各条视线到候选点的距离平方和','平行视线缺深度。带偏差的新视角也可能把点拉远。','三角测量 三角化 最小二乘 垂足 多视角 融合','tri vggt','4 9 verify'],
 calib:['棋盘格给出等长、垂直和共面三种约束','全正视时焦距和板距互相抵消。倾斜拍摄改变透视。','张正友 单应性 标定板 内参 焦距 棋盘','calib geo','2 handeye'],
 cloud:['每个可靠视差先求 Z，再沿视线放回三维','只被一台相机看见的点没有真实双目对应。','稠密 点云 遮挡 stereo 深度图 视差','fast eth amb','4 epipolar'],
 pnp:['PnP　已知物体上的三维点，反求它的位姿','共线点无法固定绕该直线的旋转。尺寸错还会带偏距离。','透视 多点 6D 6DoF mesh 物体 位姿','pose bop','contour symmetry'],
 contour:['按可见边界的偏差更新刚体位姿','直边沿自身滑动时变化很小。多条方向不同的边界更有用。','轮廓 边缘 掩码 优化 局部最优 鲁棒 ICP','pose sym','pnp 8'],
 handeye:['手眼标定　AX = XB　同一运动走两条路径','此处已知安装旋转。若只绕一根轴转，轴向安装偏移不影响观测。','安装 手眼 标定 机械臂 相机 关节','time','extrinsic clockfit'],
 clockfit:['每个延迟 τ 都重估平移 b，再比较剩余误差','匀速 v 下只能观测 b − vτ。换向后 v 变号。','时延 同步 延迟 时间戳 平移','time','7 rolling'],
 9:['BA　固定观测，联合调整相机和点，最小化投影误差平方和','此处只解中帧偏角和 9 个点。没有视差或已知长度，误差小也会多解。','bundle adjustment 光束法平差 捆绑调整 联合优化 残差 重投影 BA','ba vggt','tri scale valley'],
 scale:['全部长度 × s，则 X/Z 不变','一段可靠的毫米长度能固定尺度，世界原点和朝向仍可另选。','公制 尺度 模型 单目 绝对 距离 深度','scale mono','1 what'],
 valley:['残差相同的组合形成谷底','只加一条同方向的约束，沿谷底移动仍不受罚。','退化 耦合 优化 约束 先验 局部最优','ba calib','what verify'],
 6:['腕机看到的是指尖相对镜头的位置','相机和手一起平移，单靠这只手的图像难以识别腕位偏差。','腕位 头部 视角 外参','hand time','rig emf'],
 emf:['表面点 = 接收器位置 + 旋转后的表面偏移','EMF 测量相对位姿。即使接收器准确，指套厚度仍会改变接触。','电磁 动捕 指套 指腹 接收器 Tx Rx 触碰','hand','6 8'],
 7:['小延迟　位置偏差 ≈ −速度 × 记录延迟','正延迟取过去的位置。换向时，位置偏差也换方向。','时序 同步 延迟 接触 穿入','time','clockfit rolling'],
 rolling:['第 v 行的时刻 = 首行时刻 + v × 行间隔','逐行偏移会让直杆倾斜。所有行同时长曝光，更多表现为模糊。','果冻 卷帘快门 滚动快门 rolling shutter 时钟漂移','rs','7 clockfit'],
 8:['轮廓相合度 IoU = 交集面积 / 并集面积','正对镜头的薄片在两眼里都重合，和指尖之间仍可有缝隙。','深度 穿透 接触 掩码 IoU 交互 间隙','hand pose','emf scale'],
 symmetry:['比较两个方向各自能解释哪些可见特征','形状对称又遮住标记时，低误差不等于端序正确。','翻转 180° 歧义 纹理 旋转 物体','sym bop','pnp verify'],
 verify:['换深度、换视角，分开看带符号偏差和误差分布','重复采样可降低独立随机噪声，共同的系统偏差仍会保留。','验证 评测 P95 测试集 基准 排行榜 SOTA 指标','eth bop','4 tri 9']
}
const $=id=>document.getElementById(id)
const node=(name,txt)=>{const n=document.createElement(name);n.textContent=txt;return n}
export function atlas(id,lessons,go){
 const [rule,limit,,list,related]=topics[id]
 $('rule').textContent=rule;$('condition').textContent=limit
 const ar=$('research');ar.replaceChildren()
 for(let k of list.split(' ')){
  const [title,date,url,body]=papers[k],box=node('article',''),a=node('a',title+' ↗')
  a.href=url.startsWith('https')?url:'https://arxiv.org/abs/'+url;a.rel='noreferrer';a.target='_blank'
  box.append(node('small',date),a,node('p',body));ar.append(box)
 }
 $('seealso').replaceChildren(...related.split(' ').map(k=>{
   const b=node('button',lessons.find(l=>l.id===k).nav+' →');b.onclick=()=>go(k);return b
 }))
 $('look').oninput=e=>{
  const q=e.target.value.trim().toLowerCase()
  let count=0
  for(let b of document.querySelectorAll('#jumpgrid button')){
   const [rule,limit,terms,refs]=topics[b.dataset.id]
   const text=[b.textContent,rule,limit,terms,...refs.split(' ').map(k=>papers[k][0])].join(' ').toLowerCase()
   b.hidden=/^[a-z]{1,3}$/.test(q)?!text.split(/[^a-z0-9]+/).includes(q):!text.includes(q)
   count+=+!b.hidden
  }
  for(let group of document.querySelectorAll('#jumpgrid section'))group.hidden=!group.querySelector('button:not([hidden])')
  $('matches').textContent=count?count+' 节':'试试「光圈」「双目」「BA」或「接触」'
 }
}
