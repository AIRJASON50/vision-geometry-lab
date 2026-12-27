// Two alternatives, correct index, then a short falsifiable explanation.
export const quiz={
 camera:['芯片在合焦位置，物体靠近后会一直清楚吗？','会','不一定',2,'物距变了，光束会聚的位置也会变。'],pixel:['一个典型 Bayer 红色感光单元能直接读到几种颜色？','一种','三种',1,'另外两种颜色要用周围的单元来估计。'],
 rig:['腕机里方柱几乎不动，能判断它静止在桌上吗？','能','还不能',2,'手和方柱一起移动时，腕机也在动。看头显里的桌角，配合头姿才能区分。'],
 1:['给定内参后，点一下像素能知道什么？','一条方向','离相机多远',1,'同一条射线上的点都投到同一像素。改变深度，图像位置不会变。'],
 2:['主点右移，三维点不动，哪一列偏得最多？','最右边','各列相同',2,'主点在公式里是加法。焦距才会按离光轴的距离放大偏差。'],
 3:['画面中心完全对齐，能排除径向畸变吗？','能','不能',2,'中心半径为零。去边缘找直线，才容易看出径向变化。'],
 optics2:['整图等比例缩小到一半，水平视场会怎样？','基本不变','减半',1,'图像宽度和像素焦距都减半，两者的比值保持不变。裁剪或只改一个数才可能改变视场。'],
 extrinsic:['世界到相机的平移列 t，直接等于相机的世界位置吗？','一般不等于','总是等于',1,'令相机坐标为零，解出世界里的光心 C = −Rᵀt。'],
 4:['左右眼的对应点高度相同，深度就一定对吗？','一定对','还不够',2,'水平转偏、错误眼距和沿极线的错配都可能保留相同高度。试试右眼水平转偏。'],
 epipolar:['目标位于极线上，能说明它就是要找的那个点吗？','能','还要识别身份',2,'极线限制搜索方向。线上的多个位置都可能产生合法的交点。'],
 5:['手、相机和桌子一起平移 1 米，照片会变吗？','会','不会',2,'所有相对坐标保持不变。要知道在房间中的绝对位置，需要一个独立的房间参照。'],
 what:['正对平面，已知两眼间距，焦距未知。只看图像宽和视差，能求什么？','能求物宽','能同时求深度和焦距',1,'把图像宽度除以视差，焦距和深度一起消去。给定眼距就有物宽。'],
 tri:['多加一台标定有误的相机，误差一定更小吗？','一定更小','可能变大',2,'误差有方向时，增加错误的射线会把交点拉走。选择理想观测再给腕机加偏角，比较留出点。'],
 calib:['拍很多张相同角度的正面照，就能把未知焦距和距离分开吗？','不能','只要照片足够多',1,'重复同一几何条件只能减少一部分噪声。斜拍会给出格子近大远小的额外信息。'],
 cloud:['视差完全正确，眼距填大 10%，会发生什么？','点云尺度偏大 10%','深度不变',1,'深度与眼距成正比。点云即使看着连续，实际尺寸也可能偏。'],
 pnp:['单目图里物体网格有真实尺寸，能求米制位姿吗？','任何情况都不能','有足够可靠的对应点时可以',2,'已知物体提供了长度基准。遇到对称物、共面歧义、错配或遮挡时仍需验证多个解。'],
 contour:['把每一步的步长减小，能保证脱离错误的低谷吗？','可以','不保证',2,'错一格也可能让局部残差很小。换初值、改变对应关系、增加独立视角可以排除错误分支。'],
 handeye:['手腕只绕一根轴转，沿这根轴的安装偏移能从这些转动中求出吗？','不能','能',1,'沿轴移动，不改变绕该轴转动产生的相对位移。需要绕另一个方向的运动。'],
 clockfit:['一次匀速直线运动，能分开空间平移误差和时差吗？','能','不能',2,'匀速时错过一段时间等于固定偏移。加入停顿和反向运动，两类误差的表现就不同。'],
 9:['单台相机从多个位置观察同一静态目标，可以做 BA 吗？','可以','必须是左右两台相机',1,'BA 使用跨图像的对应点。要恢复绝对长度还需要尺度约束。这里首尾两个光心的间距是已知的。'],
 scale:['没有任何已知长度，把整套系统放大 20%，像素能发现吗？','无法发现','相机足够多就可以',1,'只要相机间距、物体、手和环境全都按同一比例放大，透视投影完全不变。'],
 valley:['损失为零，可以证明参数都是真值吗？','可以','还有可能存在多解',2,'一个测量同时被多个参数决定。独立的观测能在原先平坦的方向上增加限制。'],
 6:['腕机里的手指对齐，可以排除手腕的世界位置错误吗？','可以','不能',2,'整手和相机共同平移时，手在自己相机里的位置不变。用独立观察的头显去看。'],
 emf:['已知 Rx 中心和朝向，就知道胶垫表面到物体的距离吗？','还差外壳几何','已经知道',1,'接收器到外壳的偏移、材料形变与物体表面位置都参与距离计算。EMF 本身不测压力。'],
 7:['手保持静止时，能从间隙判断出延迟吗？','不能','能精确反推出延迟',1,'在完全静止的区间，不同时间的记录位置一样。需要运动，最好还有反转。'],
 rolling:['同一帧中杆顶与杆底的曝光时刻不同，可以用整帧平移完全补偿吗？','能','一般不能',2,'整帧时差和逐行读出的时差不同。快速运动时，同一物体在各行会偏移不同距离。'],
 8:['两眼轮廓都重合时，哪项检查更独立？','用相同参数再投影一次','已标定的侧面相机',2,'同一组错误的内参会在放置和回投时互相抵消。另一台标定独立、能看清侧面的相机可以测到间隙。'],
 symmetry:['没有纹理且完全对称，额外拍十个视角能区分两个物理上等价的朝向吗？','可以','仍然不能',2,'如果所有能看到的表面在该转动下都不变，新的轮廓也不提供方向。需要带身份的标记、特定接触或报告多个等价解。'],
 verify:['重复一百次都很稳定，能说明它准确吗？','能','需要独立参照',2,'系统偏差能在每次测量中重复出现。检查另一个距离、另一处视场，避免把校准点当验收点。']
}
const refs={
 sensor:['Basler · 光电转换与读出','https://www2.baslerweb.com/media/downloads/documents/application_notes/AW001500020_CCD_to_CMOS_Migration_Guide_LowRes-Cams.pdf'],bayer:['Basler · 彩色传感器','https://assets-ctf.baslerweb.com/dg51pdwahxgw/4rZt23DYjn7fZbbicGgawR/efb7c0ece6b3494d9e546317c25adf13/BAS1611_WP_How_MV_Cameras_Help_Medicine.pdf#page=4'],
 waves:['OpenStax · 波前与折射','https://openstax.org/books/university-physics-volume-3/pages/1-6-huygenss-principle'],
 lens:['Edmund Optics · 畸变与放大率','https://www.edmundoptics.com/knowledge-center/application-notes/imaging/distortion/'],
 model:['MIT · 相机与成像','https://visionbook.mit.edu/imaging_geometry.html'],
 cv:['OpenCV · 标定与三维重建','https://docs.opencv.org/4.x/d9/d0c/group__calib3d.html'],
 stereo:['MIT · 双目视觉','https://visionbook.mit.edu/3d_scene_understanding_stereo.html'],
 zhang:['张正友 · 平面标定方法','https://www.microsoft.com/en-us/research/wp-content/uploads/2016/11/zhan99.pdf'],
 pnp:['OpenCV · PnP','https://docs.opencv.org/4.x/d5/d1f/calib3d_solvePnP.html'],
 ba:['Ceres · 最小二乘与 BA','https://ceres-solver.readthedocs.io/latest/nnls_tutorial.html#bundle-adjustment'],
 time:['Kalibr · 时空联合标定','https://github.com/ethz-asl/kalibr/wiki/Camera-IMU-calibration'],
 map:['FoundationStereo · 双目匹配','https://github.com/NVlabs/FoundationStereo'],
 mono:['MoGe · 单图几何','https://github.com/microsoft/MoGe'],
 snu:['首尔大学 · 交互式针孔模型','https://jhugestar.github.io/snu-vision-lecture/3dvision-pinholecamera/pinhole_camera_demo.html'],
}
export const related=id=>({
  camera:'model lens',pixel:'sensor bayer',rig:'stereo model',1:'snu model',2:'model cv',3:'lens waves',optics2:'cv model',extrinsic:'model cv',4:'stereo cv',epipolar:'stereo snu',5:'model cv',
  what:'stereo model',tri:'cv stereo',calib:'zhang cv',cloud:'map mono stereo',pnp:'pnp cv',contour:'ba cv',handeye:'cv time',clockfit:'time ba',9:'ba cv',
  scale:'model stereo',valley:'ba model',6:'cv model',emf:'model cv',7:'time',rolling:'time',8:'stereo model',symmetry:'pnp',verify:'cv stereo'
}[id]||'model').split(' ').map(k=>refs[k])

// A second problem changes the givens. Reveal it only after a first attempt.
export const transfer={
 1:['物点朝右 30 mm、向前 40 mm，高度与光心相同。沿直线量多长？','40 mm','50 mm',2,'深度是 40 mm。光心到点的直线距离为 √(30² + 40²) = 50 mm。'],
 optics2:['第一格中心编号 0。主点在 320，裁左 80 列再等比缩小一半，新主点在哪？','119.75','120',1,'先减掉 80 列，再从左边界量，最后回到格心编号。即 (240 + 0.5) × 0.5 − 0.5 = 119.75。'],
 extrinsic:['世界坐标变到相机坐标只需把 X 减 60 mm，光心的世界 X 是多少？','−60 mm','+60 mm',2,'在光心，相机 X 等于 0。解 0 = X − 60，得到世界 X = 60 mm。'],
 4:['水平校正、主点相同。焦距 480 px，眼距 50 mm，同一点左右列为 325 和 301，深度是多少？','1 m','2 m',1,'视差 24 px。480 × 50 ÷ 24 = 1000 mm，即沿光轴 1 m。'],
 tri:['三个垂向量为 (3,0,0)、(−3,0,0)、(0,2,0) mm。第一步朝哪边？','正 X','正 Y',2,'按列相加得 (0,2,0)，X 方向抵消。合向量长 2 mm，三条垂距的平方和是 22 mm²。'],
 9:['2 帧各 4 个可见点。只有两处偏差为 3 和 4 px，其余为零。均方根是多少？','1.77 px','3.54 px',1,'8 处都参与了观测。√[(3² + 4²) ÷ 8] ≈ 1.77 px。被挡住、没有测到的点才不计入。'],
 7:['向右匀速 300 mm/s，记录慢 40 ms。方柱右面的手指落后了多少？','12 mm','120 mm',1,'40 ms = 0.04 s。落后 300 × 0.04 = 12 mm。换成等速向左，穿入会变成留缝。'],
 8:['真实深度 400 mm，双眼焦距都高估 5%。正对相机的薄片轮廓对齐，原处指尖离估计面多远？','0 mm','20 mm',2,'想保持 f/Z，深度也要乘 1.05。估计面在 420 mm，指尖仍在 400 mm。'],
 verify:['100 次误差一半是 +15 mm，另一半是 −15 mm。平均偏差为 0，绝对误差 P95 呢？','0 mm','15 mm',2,'去掉正负号后，100 次都是 15 mm。排第 95 的也是 15 mm。']
}
