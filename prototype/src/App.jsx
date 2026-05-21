import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  Bot,
  BrainCircuit,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Database,
  Factory,
  FileText,
  Filter,
  Headphones,
  HeartPulse,
  Layers3,
  Link2,
  MapPin,
  Menu,
  MessageSquare,
  ShieldCheck,
  Siren,
  Sparkles,
  TrendingDown,
  Users,
  Workflow,
  X,
  Zap
} from 'lucide-react';
import './styles.css';

const ChemicalFenceScene = lazy(() => import('./components/ChemicalFenceScene.jsx'));

/* ── Data ─────────────────────────────────────────────── */

const painPoints = [
  {
    icon: MessageSquare,
    title: '客户每天问一样的问题',
    text: '产品价格、规格、交期、售后政策……客服每天重复回答，新人还得翻资料。',
    arrow: 'AI 学会产品资料，7x24h 自动接待'
  },
  {
    icon: Clock,
    title: '新人培训周期长、上手慢',
    text: '新员工需要 1-3 个月才能独立处理业务，期间不断打扰老员工请教。',
    arrow: 'AI 学会企业知识，直接上岗执行'
  },
  {
    icon: TrendingDown,
    title: '销售线索跟丢、回复慢',
    text: '客户咨询后无人跟进，线索散落在微信、表单、展会名单里。',
    arrow: 'AI 自动整理线索、生成跟进话术'
  },
  {
    icon: FileText,
    title: '订单票据处理耗时间',
    text: 'PDF、Excel、截图里的订单和票据需要人工录入、核对、流转。',
    arrow: 'AI 识别+结构化，自动生成处理结果'
  }
];

const demoCases = {
  manufacturing: {
    key: 'manufacturing',
    title: '制造业订单处理员',
    subtitle: '从 PDF、Excel、微信截图中识别订单，生成生产大纲',
    icon: Factory,
    steps: [
      {
        label: '订单进入', title: '多格式订单自动识别',
        detail: '识别客户、产品、数量、交期、备注与附件要求。',
        inputs: [{ name: '客户原始资料', desc: 'PDF / Excel / 微信截图' }, { name: '知识库资料', desc: 'SOP、报价表、历史记录' }],
        outputs: [{ text: '结构化订单表', highlight: true }, { text: '可执行排产条件' }, { text: '主管确认待办' }]
      },
      {
        label: '规则匹配', title: '匹配产品资料与交付规则',
        detail: '读取产品手册、包装要求、交付历史和产能约束。',
        inputs: [{ name: '产品手册', desc: '规格、包装、工艺要求' }, { name: '产能约束表', desc: '当前产线负荷与排期' }],
        outputs: [{ text: '产品匹配报告', highlight: true }, { text: '产能可行性分析' }, { text: '交期预估' }]
      },
      {
        label: '大纲生成', title: '生成本周生产大纲',
        detail: '拆解首批交付、备料、加工、质检与发货节点。',
        inputs: [{ name: '本周订单汇总', desc: 'AI 已整理的结构化订单' }, { name: '物料库存表', desc: 'BOM 与当前库存' }],
        outputs: [{ text: '周生产计划', highlight: true }, { text: '物料需求清单' }, { text: '质检节点提醒' }]
      },
      {
        label: '风险提醒', title: '发现产能与交付风险',
        detail: '对产能瓶颈、物料缺口、交期冲突做预警。',
        inputs: [{ name: '生产排期', desc: '当前排产与待排产订单' }, { name: '供应链状态', desc: '供应商交付周期变动' }],
        outputs: [{ text: '风险预警清单', highlight: true }, { text: '调整建议方案' }, { text: '推送主管确认' }]
      },
      {
        label: '日报归档', title: '自动生成订单汇报',
        detail: '把订单变化、风险和待确认事项推给主管。',
        inputs: [{ name: '今日处理记录', desc: 'AI 全天执行日志' }, { name: '异常事件', desc: '超时、缺料、变更等' }],
        outputs: [{ text: '订单日报', highlight: true }, { text: '待确认事项汇总' }, { text: '趋势分析' }]
      }
    ]
  },
  sales: {
    key: 'sales',
    title: 'B2B 销售助理',
    subtitle: '整理线索、判意向、生成跟进话术和销售日报',
    icon: Users,
    steps: [
      {
        label: '线索进入', title: '客户咨询自动归档',
        detail: '从官网表单、微信、企微、展会名单中合并线索。',
        inputs: [{ name: '客户咨询消息', desc: '多渠道汇总的原始对话' }, { name: '企业背景资料', desc: '行业、规模、历史沟通' }],
        outputs: [{ text: '客户画像卡片', highlight: true }, { text: '线索情报整理' }, { text: '重复线索合并' }]
      },
      {
        label: '意向判断', title: '判定跟进优先级',
        detail: '结合预算、周期、痛点明确度和客户职位判断意向等级。',
        inputs: [{ name: '客户画像', desc: 'AI 已整理的线索信息' }, { name: '历史沟通记录', desc: '过往互动和报价记录' }],
        outputs: [{ text: 'A/B/C 意向分级', highlight: true }, { text: '高意向客户清单' }, { text: '沉默客户唤醒建议' }]
      },
      {
        label: '话术生成', title: '生成下一步跟进话术',
        detail: '按行业痛点生成微信、电话和会议开场建议。',
        inputs: [{ name: '跟进对象信息', desc: '客户职位、关注点' }, { name: '行业话术库', desc: '同行业成交案例话术' }],
        outputs: [{ text: '个性化跟进话术', highlight: true }, { text: '推荐沟通方式' }, { text: '最佳联系时间建议' }]
      },
      {
        label: '跟进提醒', title: '自动提醒跟进任务',
        detail: '根据客户意向等级和沟通频率自动生成待办。',
        inputs: [{ name: '跟进计划', desc: 'AI 制定的跟进节奏' }, { name: '客户动态', desc: '最新的咨询和互动' }],
        outputs: [{ text: '今日跟进清单', highlight: true }, { text: '超时未跟进预警' }, { text: '成单概率预测' }]
      },
      {
        label: '汇报生成', title: '自动生成销售日报',
        detail: '汇总新增线索、重点客户、待推进动作和风险。',
        inputs: [{ name: '全天执行记录', desc: 'AI 处理的线索和跟进' }, { name: '销售漏斗数据', desc: '各阶段线索分布' }],
        outputs: [{ text: '销售日报', highlight: true }, { text: '本周进展对比' }, { text: '风险客户预警' }]
      }
    ]
  },
  service: {
    key: 'service',
    title: 'AI 客服接待员',
    subtitle: '7x24h 自动接待、问题分流、转人工提醒',
    icon: Headphones,
    steps: [
      {
        label: '咨询接待', title: '自动识别客户意图',
        detail: '从对话中识别产品咨询、售后问题、投诉建议等意图。',
        inputs: [{ name: '客户消息', desc: '微信/官网/企微对话' }, { name: '产品知识库', desc: '产品资料、FAQ、政策' }],
        outputs: [{ text: '意图分类标签', highlight: true }, { text: '紧急程度判定' }, { text: '客户情绪分析' }]
      },
      {
        label: '自动回答', title: '基于知识库生成回复',
        detail: '匹配产品资料和售后政策，生成准确回复。',
        inputs: [{ name: '匹配到的知识条目', desc: '相关产品/政策/FAQ' }, { name: '客户历史记录', desc: '过往咨询和订单' }],
        outputs: [{ text: '个性化回复内容', highlight: true }, { text: '相关产品推荐' }, { text: '回复准确率自评' }]
      },
      {
        label: '线索捕获', title: '自动收集购买意向',
        detail: '识别价格询问、交期确认、样品需求等购买信号。',
        inputs: [{ name: '对话内容', desc: 'AI 持续分析对话流' }, { name: '购买信号词库', desc: '高意向关键词列表' }],
        outputs: [{ text: '客户线索卡片', highlight: true }, { text: '意向评分' }, { text: '推荐跟进动作' }]
      },
      {
        label: '智能分流', title: '复杂问题自动转人工',
        detail: '对投诉、技术问题、大客户咨询自动升级转交。',
        inputs: [{ name: '问题复杂度评估', desc: 'AI 判断处理难度' }, { name: '人工客服排班', desc: '可用客服与技能标签' }],
        outputs: [{ text: '转工单摘要', highlight: true }, { text: '推荐处理人' }, { text: '上下文自动传递' }]
      },
      {
        label: '服务日报', title: '生成接待数据报告',
        detail: '汇总咨询量、自助解决率、转人工率和客户满意度。',
        inputs: [{ name: '全天对话记录', desc: 'AI 自动归档' }, { name: '客户反馈数据', desc: '满意度评价与投诉' }],
        outputs: [{ text: '客服日报', highlight: true }, { text: '热点问题 TOP10' }, { text: '服务改进建议' }]
      }
    ]
  },
  chemical: {
    key: 'chemical',
    title: '化工安全围栏员',
    subtitle: '人员定位、电子围栏、设备状态和作业任务统一研判',
    icon: Siren,
    steps: [
      {
        label: '数据接入', title: '接入定位与设备状态',
        detail: '采集员工定位、围栏边界、班组任务、设备运行状态。',
        inputs: [{ name: 'GPS 定位流', desc: 'E-041 进入厕所/休息区 12 分钟' }, { name: '设备状态', desc: 'P-201 泵组故障，附近有人靠近' }],
        outputs: [{ text: '厂区安全态势底图', highlight: true }, { text: '设备状态汇总' }, { text: '人员分布热力图' }]
      },
      {
        label: '围栏识别', title: '识别关键区域停留',
        detail: '区分休息区、装置区、罐区、检修区等区域语义，计算停留时长。',
        inputs: [{ name: '围栏区域定义', desc: '各区域边界与风险等级' }, { name: '人员轨迹数据', desc: '实时定位与历史轨迹' }],
        outputs: [{ text: '围栏事件与轨迹回放', highlight: true }, { text: '异常停留记录' }, { text: '区域人员统计' }]
      },
      {
        label: '行为复核', title: '判断"合理停留"与"需复核异常"',
        detail: '结合工单、巡检路线和历史习惯，避免粗暴给员工贴标签。',
        inputs: [{ name: '异常事件', desc: 'AI 识别的异常停留' }, { name: '工单与巡检任务', desc: '当班任务与路线' }],
        outputs: [{ text: '异常证据链', highlight: true }, { text: '复核建议' }, { text: '合理停留排除记录' }]
      },
      {
        label: '设备联动', title: '把人员靠近与设备故障联动',
        detail: '当设备异常时，自动关联附近人员和处置记录。',
        inputs: [{ name: '设备报警信息', desc: 'P-201 泵组故障报警' }, { name: '附近人员轨迹', desc: '故障设备 10 米内人员' }],
        outputs: [{ text: '高风险靠近提醒', highlight: true }, { text: '紧急疏散建议' }, { text: '处置记录关联' }]
      },
      {
        label: '管理汇报', title: '生成值守简报和整改闭环',
        detail: '面向高层、安全主管和班组长生成日报、待办和复盘材料。',
        inputs: [{ name: '全天事件汇总', desc: '围栏、设备、复核全部记录' }, { name: '整改落实情况', desc: '历史待办的执行状态' }],
        outputs: [{ text: '安全事件闭环留痕', highlight: true }, { text: '值守简报' }, { text: '整改跟踪报表' }]
      }
    ]
  }
};

/* ── Case Studies Data ────────────────────────────────── */

const caseStudies = {
  chemical: {
    title: '化工安全生产',
    subtitle: '从"GPS围栏+计时"到"行为-设备-环境联合推理"',
    description: '化工厂需要的不是更密的围栏，而是能理解化工场景规则的Agent。智为AI提供三层智能架构，精准判断真实危险，大幅降低误报。',
    icon: Siren,
    painPoints: [
      { tag: '痛点 1', title: '误报疲劳', text: '控制室每天300次报警，98%是假的。真遇险时，没人注意。' },
      { tag: '痛点 2', title: '隐私抵触', text: 'GPS查岗引发员工抵触，故意丢设备、关手环，监控形同虚设。' },
      { tag: '痛点 3', title: '设备人员脱节', text: '设备报警与人员位置脱节，不知道附近有没有人，该不该疏散。' }
    ],
    architecture: [
      { label: '每人一个', title: '人员行为Agent', desc: '融合GPS/UWB、心率、工单、历史轨迹，输出状态（正常/滞留/求救）' },
      { label: '每设备一个', title: '设备状态Agent', desc: '融合DCS、振动、温度、腐蚀数据，输出健康度+异常模式' },
      { label: '中心级', title: '协同仲裁Agent', desc: '解决人与设备的状态冲突，触发联动规则，输出唯一可信报警' }
    ],
    features: [
      { icon: MapPin, title: '多源融合定位', text: 'GPS+UWB+蓝牙AOA+惯性导航，信号丢失时自动切换，输出位置置信度' },
      { icon: CalendarCheck, title: '工单双向对接', text: '读取工单状态，停留区域与工单匹配时自动标记"正常作业"，不误报' },
      { icon: HeartPulse, title: '被动式求救检测', text: '突然倒地、高危区静止超时、异常奔跑，自动触发三级响应，无需员工操作' },
      { icon: Filter, title: '置信度漏斗', text: '低置信度只记日志，中置信度推送确认，高置信度直接联动，报警从300次/天降至15次' },
      { icon: Zap, title: '设备人员联动', text: '设备异常时自动查询周边人员，只定向推送风险人员，避免无效广播' },
      { icon: ShieldCheck, title: '防爆+边缘自治', text: 'Ex ib防爆认证，断网时边缘网关独立运行24小时，不依赖云端' }
    ],
    results: [
      { value: '300→15', label: '日均报警次数（次）' },
      { value: '8→2分钟', label: '真实危险响应时间' },
      { value: '92%', label: '员工接受率' }
    ],
    pilot: [
      { phase: '第1-2周', text: '选取1个反应单元，部署UWB基站+融合GPS，定位精度<0.5米' },
      { phase: '第3-4周', text: '接入工单系统、3台关键设备DCS数据' },
      { phase: '第5-8周', text: '运行协同仲裁Agent，对比传统报警，误报率降低70%' },
      { phase: '第9-12周', text: '培训操作员，收集反馈，推广至全厂' }
    ],
    hasScene: true
  },
  manufacturing: {
    title: '制造业订单管理',
    subtitle: '从多格式订单到生产大纲，自动识别、匹配、排产',
    description: '订单散落在PDF、Excel、微信截图里，人工录入耗时易错。智为AI自动识别订单、匹配产品资料和产能，生成可执行生产大纲。',
    icon: Factory,
    painPoints: [
      { tag: '痛点 1', title: '订单格式混乱', text: '客户发来PDF、Excel、截图、微信消息，格式不统一，人工录入耗时易错。' },
      { tag: '痛点 2', title: '交期失控', text: '手动排产无法实时考虑产能变化和物料缺口，交期承诺经常落空。' },
      { tag: '痛点 3', title: '依赖老员工经验', text: '订单处理依赖少数老员工的记忆和经验，新人无法独立上岗。' }
    ],
    features: [
      { icon: FileText, title: '多格式自动识别', text: 'AI自动从PDF、Excel、截图中提取客户、产品、数量、交期信息' },
      { icon: Database, title: '产品资料智能匹配', text: '自动关联产品手册、包装要求、历史交付记录和产能约束' },
      { icon: BrainCircuit, title: '智能排产建议', text: '综合产能、物料、交期约束，生成可执行的生产大纲和备料计划' },
      { icon: Bell, title: '风险预警', text: '自动发现产能瓶颈、物料缺口、交期冲突，推送主管确认' },
      { icon: Workflow, title: '自动日报生成', text: '汇总订单变化、风险和待确认事项，推给主管复核' },
      { icon: CheckCircle2, title: '人工复核节点', text: '关键决策（排产变更、交期调整）自动推送主管确认后执行' }
    ],
    results: [
      { value: '80%', label: '订单处理效率提升' },
      { value: '95%+', label: '信息提取准确率' },
      { value: '7天', label: '完成岗位试点' }
    ],
    hasScene: false
  },
  sales: {
    title: 'B2B销售管理',
    subtitle: '从线索整理到跟进话术，让销售团队专注高价值客户',
    description: '线索散落在多个渠道，跟进不及时丢单。智为AI自动整理线索、判定意向、生成话术，让销售专注成交。',
    icon: Users,
    painPoints: [
      { tag: '痛点 1', title: '线索跟丢', text: '客户咨询后无人跟进，线索散落在微信、表单、展会名单里。' },
      { tag: '痛点 2', title: '回复慢丢单', text: '客户问产品参数，销售翻资料找半天，回复不及时，客户转投竞品。' },
      { tag: '痛点 3', title: '管理盲区', text: '老板不知道每天多少新线索、哪些客户在流失、销售在忙什么。' }
    ],
    features: [
      { icon: Link2, title: '多渠道线索合并', text: '自动从官网表单、微信、企微、展会名单中归档和去重线索' },
      { icon: Sparkles, title: '意向自动分级', text: '结合预算、周期、痛点明确度判定A/B/C跟进优先级' },
      { icon: MessageSquare, title: '个性化话术生成', text: '按行业痛点和客户角色生成微信、电话、会议开场建议' },
      { icon: Bell, title: '跟进任务提醒', text: '根据意向等级和沟通频率自动生成跟进待办和超时预警' },
      { icon: FileText, title: '销售日报自动生成', text: '汇总新增线索、重点客户、待推进动作和风险预警' },
      { icon: BadgeCheck, title: '新人快速上手', text: 'AI已学会企业产品资料，新销售可直接用AI辅助回答客户问题' }
    ],
    results: [
      { value: '3x', label: '线索跟进速度' },
      { value: '50%', label: '线索转化率提升' },
      { value: '60%', label: '事务性工作时间减少' }
    ],
    hasScene: false
  }
};

const scenarios = [
  { icon: Factory, title: '制造业订单处理员', desc: '识别多格式订单，匹配产品资料，生成生产大纲和交期预警。', industry: '主机厂 / 零部件 / 五金加工' },
  { icon: Users, title: 'B2B 销售助理', desc: '线索整理、客户画像、意向分级、跟进话术和销售日报。', industry: '设备 / 软件 / 企业服务销售' },
  { icon: Headphones, title: 'AI 客服接待员', desc: '7x24h 接待、问题分流、线索捕获、自动转人工。', industry: '教育 / 医美 / 本地生活 / 售后' },
  { icon: Siren, title: '化工安全围栏员', desc: '人员定位、电子围栏、设备联动和安全事件闭环复核。', industry: '化工园区 / 精细化工 / 危险源管理' },
  { icon: FileText, title: '财务票据助理', desc: '票据识别、对账差异、付款提醒和财务数据结构化。', industry: '贸易 / 服务 / 制造业' },
  { icon: Layers3, title: '标书与方案助理', desc: '资料检索、需求分解、方案初稿和投标清单生成。', industry: '工程 / 政企 / 系统集成' }
];

const deliverySteps = [
  { num: '1', title: '岗位诊断', text: '选择一个重复、低复杂度、可被规则描述的岗位流程。', days: 'Day 1-2' },
  { num: '2', title: '资料导入', text: '导入制度、SOP、表格、历史记录、话术和业务样本。', days: 'Day 3-5' },
  { num: '3', title: '数字员工配置', text: '定义输入来源、判断规则、输出格式和人工复核节点。', days: 'Day 5-7' },
  { num: '4', title: '试点上线', text: '先在一个岗位、一个区域或一个团队里跑通闭环。', days: 'Day 7-10' },
  { num: '5', title: '持续优化', text: '根据真实反馈优化知识库、流程规则和自动化动作。', days: 'Day 10+' }
];

/* ── Components ───────────────────────────────────────── */

function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '#product', label: '产品' },
    { href: '#demo', label: '产品演示' },
    { href: '#cases', label: '案例' },
    { href: '#scenarios', label: '场景' },
    { href: '#delivery', label: '交付' }
  ];

  return (
    <>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="智为AI 首页">
          <span className="brand-mark">智</span>
          <span>智为AI</span>
        </a>
        <nav className="header-nav" aria-label="主导航">
          {navLinks.map(link => (
            <a key={link.href} href={link.href}>{link.label}</a>
          ))}
        </nav>
        <a className="btn btn-primary header-cta" href="#contact">
          预约演示<ArrowRight size={16} />
        </a>
        <button
          className="mobile-toggle"
          type="button"
          aria-label="打开菜单"
          onClick={() => setMobileOpen(true)}
        >
          <Menu size={22} />
        </button>
      </header>

      <div className={`mobile-nav ${mobileOpen ? 'open' : ''}`}>
        <div className="mobile-nav-inner">
          <button
            className="mobile-nav-close"
            type="button"
            aria-label="关闭菜单"
            onClick={() => setMobileOpen(false)}
          >
            <X size={22} />
          </button>
          <nav className="mobile-nav-links">
            {navLinks.map(link => (
              <a key={link.href} href={link.href} onClick={() => setMobileOpen(false)}>
                {link.label}
              </a>
            ))}
            <a
              href="#contact"
              onClick={() => setMobileOpen(false)}
              style={{ marginTop: '8px', color: 'var(--cyan-deep)' }}
            >
              预约演示
            </a>
          </nav>
        </div>
      </div>
    </>
  );
}

function Hero() {
  return (
    <section id="top" className="hero">
      <div className="container">
        <div className="kicker"><Sparkles size={14} /> 服务于中小企业的数字员工平台</div>
        <h1>
          <span>7天</span>，在你的企业<br />部署一个数字员工
        </h1>
        <p className="hero-subtitle">
          不是聊天机器人，而是能学会你的业务流程、替你稳定执行岗位工作的AI员工。从订单、销售、客服到安全巡检，选一个重复岗位，让AI替你跑起来。
        </p>
        <div className="hero-actions">
          <a className="btn btn-primary" href="#contact">
            预约演示<ArrowRight size={18} />
          </a>
          <a className="btn btn-secondary" href="#demo">
            看产品如何工作
          </a>
        </div>
        <div className="hero-metrics">
          <div className="metric-card">
            <div className="metric-value">7-15天</div>
            <div className="metric-label">完成一个岗位试点</div>
          </div>
          <div className="metric-card">
            <div className="metric-value">30-70%</div>
            <div className="metric-label">替代重复岗位劳动</div>
          </div>
          <div className="metric-card">
            <div className="metric-value">7x24h</div>
            <div className="metric-label">持续在线执行</div>
          </div>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { icon: Database, label: '企业资料' },
    { icon: BrainCircuit, label: 'Agent 学习' },
    { icon: Workflow, label: '流程执行' },
    { icon: CheckCircle2, label: '人工复核' }
  ];

  return (
    <section className="flow-section">
      <div className="container">
        <div className="flow-strip">
          {steps.map((step, i) => {
            const Icon = step.icon;
            return (
              <span key={step.label}>
                {i > 0 && <ArrowRight size={18} className="flow-arrow" />}
                <div className="flow-step">
                  <Icon size={18} />
                  {step.label}
                </div>
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function PainPoints() {
  return (
    <section id="product" className="section">
      <div className="container">
        <div className="section-head">
          <div className="kicker">你的企业可能正在面临</div>
          <h2>重复劳动正在消耗你的团队</h2>
          <p>
            中小企业最大的成本不是工资，而是培训、流失、错失跟进和回复慢。智为AI帮你在最重复的岗位上，用数字员工替人执行。
          </p>
        </div>
        <div className="pain-grid">
          {painPoints.map(({ icon: Icon, title, text, arrow }) => (
            <article className="pain-card" key={title}>
              <div className="pain-icon"><Icon size={22} /></div>
              <h3>{title}</h3>
              <p>{text}</p>
              <div className="pain-arrow">
                <ArrowRight size={14} /> {arrow}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function DemoPanel({ step }) {
  return (
    <div className="demo-content">
      <div className="demo-panel">
        <div className="demo-panel-label">业务输入</div>
        {step.inputs.map((input, i) => (
          <div className="demo-input-card" key={i}>
            <strong>{input.name}</strong>
            <span>{input.desc}</span>
          </div>
        ))}
      </div>
      <div className="demo-agent-core">
        <div className="demo-agent-icon"><Bot size={28} /></div>
        <strong>智为AI 正在执行</strong>
        <span>{step.title}</span>
      </div>
      <div className="demo-panel">
        <div className="demo-panel-label">业务结果</div>
        {step.outputs.map((output, i) => (
          <div className={`demo-output-card ${output.highlight ? 'primary' : ''}`} key={i}>
            <strong>{output.text}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

function AgentDemo() {
  const [activeCase, setActiveCase] = useState('manufacturing');
  const [activeStep, setActiveStep] = useState(0);
  const demo = demoCases[activeCase];
  const currentStep = demo.steps[activeStep];

  return (
    <section id="demo" className="section section-alt">
      <div className="container">
        <div className="section-head">
          <div className="kicker">产品演示</div>
          <h2>同一个平台，按不同岗位流程训练</h2>
          <p>点击切换场景，查看数字员工如何处理真实业务。每个场景都展示从输入到结果的完整执行过程。</p>
        </div>

        <div className="demo-tabs">
          {Object.entries(demoCases).map(([key, item]) => {
            const TabIcon = item.icon;
            return (
              <button
                key={key}
                className={`demo-tab ${key === activeCase ? 'active' : ''}`}
                type="button"
                onClick={() => { setActiveCase(key); setActiveStep(0); }}
              >
                <TabIcon size={16} />
                {item.title}
              </button>
            );
          })}
        </div>

        <div className="demo-workspace">
          <div className="demo-titlebar">
            <div>
              <h3>{demo.title}</h3>
              <span>{demo.subtitle}</span>
            </div>
          </div>
          <div className="demo-step-nav">
            {demo.steps.map((step, i) => (
              <button
                key={step.label}
                className={`demo-step-btn ${i === activeStep ? 'active' : ''} ${i < activeStep ? 'done' : ''}`}
                type="button"
                onClick={() => setActiveStep(i)}
              >
                <span className="demo-step-num">{i + 1}</span>
                {step.label}
              </button>
            ))}
          </div>
          <DemoPanel step={currentStep} />
        </div>
      </div>
    </section>
  );
}

function ChemicalSceneLoader() {
  const [shouldLoadScene, setShouldLoadScene] = useState(false);

  useEffect(() => {
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(() => setShouldLoadScene(true), { timeout: 900 });
      return () => window.cancelIdleCallback(id);
    }

    const timer = window.setTimeout(() => setShouldLoadScene(true), 300);
    return () => window.clearTimeout(timer);
  }, []);

  return shouldLoadScene ? (
    <Suspense
      fallback={(
        <div className="scene-placeholder loading">
          <strong>正在加载 3D 厂区演示</strong>
          <p>人员定位、电子围栏与设备状态场景准备中...</p>
        </div>
      )}
    >
      <ChemicalFenceScene />
    </Suspense>
  ) : (
    <div className="scene-placeholder loading">
      <strong>正在加载 3D 厂区演示</strong>
      <p>人员定位、电子围栏与设备状态场景准备中...</p>
    </div>
  );
}

function CaseStudies() {
  const [activeCase, setActiveCase] = useState('chemical');
  const data = caseStudies[activeCase];
  const CaseIcon = data.icon;

  return (
    <section id="cases" className="section">
      <div className="container">
        <div className="section-head">
          <div className="kicker">案例演示</div>
          <h2>真实行业案例，看数字员工如何落地</h2>
          <p>每个案例都展示：客户痛点是什么、智为AI怎么解决、落地效果如何。</p>
        </div>

        <div className="case-tabs">
          {Object.entries(caseStudies).map(([key, item]) => {
            const TabIcon = item.icon;
            return (
              <button
                key={key}
                className={`case-tab ${key === activeCase ? 'active' : ''}`}
                type="button"
                onClick={() => setActiveCase(key)}
              >
                <TabIcon size={18} />
                {item.title}
              </button>
            );
          })}
        </div>

        <div className="case-subhead">
          <h3>{data.subtitle}</h3>
          <p>{data.description}</p>
        </div>

        {/* Pain Points */}
        <div className="case-pain-grid">
          {data.painPoints.map((pt) => (
            <article className="case-pain-card" key={pt.title}>
              <span className="tag">{pt.tag}</span>
              <h4>{pt.title}</h4>
              <p>{pt.text}</p>
            </article>
          ))}
        </div>

        {/* Architecture (chemical only) */}
        {data.architecture && (
          <>
            <div className="section-head" style={{ marginBottom: '24px' }}>
              <div className="kicker"><Layers3 size={14} /> 三层Agent架构</div>
              <h2 style={{ fontSize: 'clamp(22px, 3vw, 32px)' }}>每一名员工、每一台设备，都有一个专属Agent</h2>
            </div>
            <div className="architecture-strip">
              {data.architecture.map((arch) => (
                <div className="arch-card" key={arch.title}>
                  <span className="arch-label">{arch.label}</span>
                  <h4>{arch.title}</h4>
                  <p>{arch.desc}</p>
                </div>
              ))}
            </div>
          </>
        )}

        {/* 3D Scene (chemical only) */}
        {data.hasScene && (
          <div className="case-scene-wrap">
            <div className="case-scene-label">实时态势感知 · 3D 厂区场景</div>
            <ChemicalSceneLoader />
          </div>
        )}

        <hr className="case-divider" />

        {/* Solution Features */}
        <div className="section-head" style={{ marginBottom: '24px' }}>
          <h2 style={{ fontSize: 'clamp(22px, 3vw, 32px)' }}>产品能力</h2>
        </div>
        <div className="feature-grid">
          {data.features.map(({ icon: FIcon, title, text }) => (
            <div className="feature-card" key={title}>
              <div className="feature-icon"><FIcon size={18} /></div>
              <div>
                <h4>{title}</h4>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Results */}
        <div className="result-bar">
          {data.results.map((r) => (
            <div className="result-item" key={r.label}>
              <div className="result-value">{r.value}</div>
              <div className="result-label">{r.label}</div>
            </div>
          ))}
        </div>

        {/* Pilot Plan (chemical only) */}
        {data.pilot && (
          <>
            <div className="section-head" style={{ marginTop: '48px', marginBottom: '24px' }}>
              <div className="kicker">试点路线</div>
              <h2 style={{ fontSize: 'clamp(22px, 3vw, 32px)' }}>3个月在一个装置区见效</h2>
            </div>
            <div className="pilot-grid">
              {data.pilot.map((step) => (
                <div className="pilot-step" key={step.phase}>
                  <span className="pilot-phase">{step.phase}</span>
                  <p>{step.text}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function Scenarios() {
  return (
    <section id="scenarios" className="section section-alt">
      <div className="container">
        <div className="section-head">
          <div className="kicker">落地场景</div>
          <h2>先从一个高频岗位开始，再复制到更多业务流程</h2>
          <p>智为AI不是一个行业工具，而是一个通用的数字员工平台。按你的企业岗位流程训练，适配不同行业。</p>
        </div>
        <div className="scenario-grid">
          {scenarios.map(({ icon: Icon, title, desc, industry }) => (
            <article className="scenario-card" key={title}>
              <div className="scenario-icon"><Icon size={20} /></div>
              <h3>{title}</h3>
              <p className="desc">{desc}</p>
              <span className="industry">{industry}</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Delivery() {
  return (
    <section id="delivery" className="section">
      <div className="container">
        <div className="section-head">
          <div className="kicker">交付方式</div>
          <h2>不先做大系统，先让一个岗位跑起来</h2>
          <p>选一个岗位、导入一批资料、跑通一个流程，再逐步扩展到更多数字员工。</p>
        </div>
        <div className="delivery-timeline">
          {deliverySteps.map(({ num, title, text, days }) => (
            <div className="delivery-step" key={num}>
              <div className="delivery-step-num">{num}</div>
              <h3>{title}</h3>
              <p>{text}</p>
              <span className="days">{days}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section id="contact" className="contact-section">
      <div className="container">
        <div className="contact-layout">
          <div className="contact-copy">
            <div className="kicker">预约演示</div>
            <h2>先选一个重复岗位，让智为AI替你跑一遍</h2>
            <p>
              适合老板、业务主管、安全负责人、销售负责人和渠道伙伴。我们会根据你的行业和岗位，安排30分钟产品演示。
            </p>
            <p style={{ marginTop: '12px', fontSize: '14px', color: 'rgba(255,255,255,0.4)' }}>
              试点费用 1-2 万元起 · 7-15 天交付 · 可在线演示
            </p>
          </div>
          <form className="lead-form" onSubmit={e => e.preventDefault()}>
            <label>
              姓名
              <input type="text" placeholder="你的姓名" />
            </label>
            <label>
              公司/行业
              <input type="text" placeholder="例如：XX化工 / 制造业 / B2B销售" />
            </label>
            <label>
              联系方式
              <input type="text" placeholder="手机号或微信" />
            </label>
            <label>
              想试点的岗位
              <input type="text" placeholder="例如：订单处理员、销售助理、安全围栏员" />
            </label>
            <button className="btn" type="submit">
              预约 30 分钟产品演示
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  const year = useMemo(() => new Date().getFullYear(), []);
  return (
    <footer className="site-footer container">
      <strong>智为AI</strong>
      <span>{year} · 服务于中小企业的数字员工</span>
    </footer>
  );
}

/* ── App ──────────────────────────────────────────────── */

function App() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <HowItWorks />
        <PainPoints />
        <AgentDemo />
        <CaseStudies />
        <Scenarios />
        <Delivery />
        <Contact />
      </main>
      <Footer />
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
