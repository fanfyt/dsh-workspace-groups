# 工作区分类 · DSH 插件

把 DeepSeek Harness 侧栏的工作区浏览区换成可按自定义分类折叠管理的视图：新建、重命名、删除分类，并把工作区拖动到不同分类中。分类、分类内的工作区顺序与折叠状态持久保存。

项目地址：[github.com/fanfyt/dsh-workspace-groups](https://github.com/fanfyt/dsh-workspace-groups)。许可证：[MIT](LICENSE)。当前验证版本：DSH Desktop 运行时 `0.2.2-rc.5`。

## 安装

- **DSH 应用内插件市场（dshmarket）**：条目收录后，在「插件 → 插件市场」搜索 **工作区分类** / **Workspace categories** 并安装。市场条目由 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 收录。
- **GitHub 源码**（插件没有构建步骤或第三方依赖）：

  ```sh
  # 普通 Web profile；把 web 换成实际 profile 名
  dsh plugin --profile web add github:fanfyt/dsh-workspace-groups
  ```

  DSH Desktop 的 profile 由应用管理；收录前可在应用的插件页添加本地目录或包，收录后在插件市场一键安装。
- 安装或更新后，按宿主提示刷新页面/重启 DSH。停用或卸载插件后，原生工作区浏览区会恢复。

## 功能

- **分类管理**：侧栏「工作区」标题栏的 **新建分类** 打开内联表单；每个分类标题栏带重命名和删除按钮。删除前会显示内联确认，并说明其中工作区将移到「未分类」。删除分类不会删除工作区或任何会话。
- **拖动归类**：创建任意分类后，工作区行可以拖动。拖到分类标题或分类空白处会追加到该分类；拖到某个工作区行的上半/下半部会插入到它之前/之后，也可以跨分类拖动。拖到「未分类」分类会将该工作区移出所有分类。空分类显示放置提示。每个工作区的 `⋯` 菜单里还有「移动到分类」列表，可在不方便拖动（触屏、键盘操作）时把工作区追加到目标分类或移到「未分类」。
- **折叠**：分类与工作区默认展开；它们的折叠状态保存在插件状态中。「未分类」同样可折叠并持久保存；「其他会话」和「已归档」默认折叠，当前选中的未分组会话会自动展开「其他会话」。
- **工作区操作**：工作区行右侧的 `＋` 新建或重新打开该工作区的空白会话；`⋯` 菜单提供重命名工作区、删除工作区登记和「移动到分类」。目录与已有会话始终保留；删除登记后，会话移到并自动展开「其他会话」，可从那里继续打开。
- **会话浏览**：工作区下按最近更新时间列出会话（当前空白会话排在最前，已固定会话排在前面），显示等待、运行中、未读完成等主要状态点与相对时间。点击会话打开；空白会话显示「新会话」，无标题会话显示「未命名」。固定标记和运行中子代理计数不显示，但固定排序仍生效。
- **原生会话菜单保留**：会话行的 `⋯` 按钮与右键菜单直接复用 DSH 原生会话菜单，因此重命名、固定、分叉、复制会话 ID、归档/取消归档、归档中的「停止并归档」确认框与撤销提示仍然可用。
- **其他会话与已归档**：不属于任何工作区的会话集中在「其他会话」；已归档会话集中在「已归档」。已归档会话不可直接打开，可在右键菜单或 `⋯` 菜单中取消归档。
- **添加工作区**：标题栏的文件夹加号按钮调用 DSH 目录选择器，登记工作区并自动开始一个空白会话。宿主目录选择器不可用时会在列表顶部显示错误提示。

## 界面位置

安装并启用后，它接管左侧栏的工作区/会话浏览区（`sidebar.workspaces` 槽位，单占位槽位以更低优先级渲染，因此用 `priority: -1` 覆盖默认优先级 0 的原生浏览区）。原生侧栏外壳、新建会话入口、面板导航、设置、侧栏脚部动作以及其他插件不受影响。停用或卸载本插件后，原生浏览区会自动恢复显示。

## 数据与存储

- 分类数据由插件 Host 角色保存到当前 DSH 数据目录：

  ```text
  <DSH_HOME>/storages/workspace-groups.json
  ```

  Windows Desktop 默认即 `C:\Users\<用户名>\.dsh\storages\workspace-groups.json`。文件先写入同目录临时文件再原子替换。若文件损坏或结构无效，启动时会把它改名为 `workspace-groups.json.corrupt-<时间戳>` 并以空分类开始，不会静默覆盖原文件。
- 浏览器与 Host 之间只有本机同源请求：`POST /api/dsh-workspace-groups/state` 读取状态，`POST /api/dsh-workspace-groups/save` 写入状态。请求由 DSH 连接承载器做来源与会话校验，插件不访问外网，也不上传工作区或会话内容。
- 工作区、会话、归档与固定状态仍由 DSH 原生 Workspace Controller 和 Session Controller 管理，插件不修改工作区目录、会话日志或原生 `storages/workspace.json`。
- 删除插件不会删除分类文件；如需彻底清除，可手动删除上述 JSON 文件。

## 与原生工作区浏览区的差异

本插件为了把分类折叠树放进侧栏，替换了原生的整个工作区浏览区。以下视图能力不在本版本中：

- 原生会话搜索（标题与对话内容搜索）以及其快捷键入口；搜索命令仍由宿主侧的原生浏览逻辑注册，因此按下对应快捷键不会触发本插件界面。
- 原生视图菜单（按 Workspace / Workspace Tree / 单列表分组、Last updated / Manual 排序、已归档筛选，以及 Manual 模式下的会话手动排序）；本插件固定按「固定优先 + 最近更新」列出会话，已归档会话单独放在「已归档」。
- 原生工作区的右键上下文菜单和其他插件贡献给 `workspace` 目标的工作区菜单（本插件用内联 `⋯` 菜单提供重命名、删除和移动到分类）。
- 原生 `workspace.add` 快捷键：命令仍由宿主注册，但不再驱动标题栏之外的目录选择流程；请使用标题栏的添加工作区按钮。
- 会话行的悬停快捷按钮（固定/归档）、会话行 leading/trailing/hover 扩展槽（例如计划任务标记）以及运行中子代理计数；会话的 `⋯`/右键原生菜单仍完整保留。
- 添加工作区不再使用原生的目录选择流程；本插件直接调用宿主目录选择器。在只提供内置浏览式选择器的部署中，标题栏添加按钮可能只显示失败提示。

以下能力保留或替代实现：添加/重命名/删除工作区登记、新建会话、打开会话、会话右键/`⋯` 原生菜单、归档/固定/分叉/复制 ID、空白会话复用与草稿保持、工作区访问权限判断、已归档会话恢复入口。

## 配置

无需配置。`cordis.patch.yml` 只插入一行 Host 插件：

```yaml
- insert:
    - id: workspace-groups
      name: '@fanfyt/dsh-workspace-groups'
```

## 验证状态与已知限制

- 已在当前安装的 DSH Desktop（桌面应用运行时 `0.2.2-rc.5`，profile `desktop`）上安装：插件管理器返回 `application: applied` 且无警告；Host 启动摘要为 0 失败；Client Slot 检查显示 `sidebar.workspaces` 的生效实现为 priority `-1`（active），原生实现 priority `0` 被遮住。26 项本地检查覆盖 Host 路由与状态校验、状态迁移助手、客户端注册和双语词典键覆盖。
- 客户端修改经 DSH 客户端热重载生效已另行确认：通过临时的插件优先级探针确认最新 `client.js` 修订被加载；渲染器日志确认浏览器对 `POST api/dsh-workspace-groups/state` 的首次读取成功，且没有 `slot entry crashed` 记录。探针已还原，最终文件使用 priority `-1`。
- 验证期间真实 profile 的 `<DSH_HOME>/storages/workspace-groups.json` 已出现由运行中的 Host 路由写入的状态文档（包含分类、工作区归属和折叠字段），说明真实浏览器中的保存链路已被触发并成功落盘。由于当前会话没有浏览器控制能力，我仍无法自行完成截图、拖放操作手感、多窗口冲突或目录选择器的回归验证；其余运行时证据来自 Host 日志、渲染器日志、该状态文件和 Client Slot 检查。
- 拖放基于 HTML5 原生拖放，面向桌面鼠标/触控板；触屏设备上不提供长按拖动，请用工作区 `⋯` 菜单的「移动到分类」。
- 在提供侧栏轨道的布局中，收起成 56px 图标栏时本区域只显示上下排列的 36px 新建分类与添加工作区按钮，不显示工作区列表；在 Windows 标题栏布局等由宿主自行隐藏该区域的收起状态里，收起后不会显示这两个按钮。
- 分类是一层平铺列表，不支持分类嵌套或分类之间拖动排序。分类不能重名（忽略大小写，两侧各去掉首尾空格），最长 40 个字符；客户端与 Host 都将分类数限制在 100，Host 另将工作区分配数限制在 5000。
- 分类文件由同一 DSH 数据目录下的多个 profile 共享。多个窗口同时打开时不会自动合并：每个窗口只在打开时读取一次分类文档，之后每次修改都会提交完整文档，因此最后完成的保存会覆盖另一窗口刚写入的分类修改（可能丢失另一窗口的分类变更）。工作区与会话列表本身仍通过原生流实时更新。建议同一时间只保留一个编辑分类的窗口；若要支持并发编辑，需要在 Host 侧增加文档修订号或合并协议。

## English

**Workspace categories** (`@fanfyt/dsh-workspace-groups`) replaces the DSH sidebar workspace browser with collapsible custom categories. Install it from the DSH plugin market (once listed) or, for a web profile, with `dsh plugin --profile web add github:fanfyt/dsh-workspace-groups`. Create, rename, and delete categories inline; drag workspaces between categories or onto a workspace-row edge to reorder, or use **Move to category** in a workspace's `⋯` menu when dragging is inconvenient. Collapse categories, workspaces, Uncategorized, Other sessions, and Archived. Category state is validated on the Host and stored atomically in `<DSH_HOME>/storages/workspace-groups.json`; the browser talks to two authenticated, same-origin routes. Session context menus (rename, pin, fork, copy ID, archive, unarchive, and the stop-and-archive confirmation) and native workspace/session permissions remain in use. Deleting a category never deletes workspaces or sessions; deleting a workspace registration moves its sessions into the auto-expanded Other sessions group. The plugin replaces the shipped workspace browser, so session search, the view-options menu, plugin-contributed workspace context menus, the native `workspace.add`/session-search shortcut entry points, session-row hover quick buttons and leading/trailing/hover slot decorations, and pinned/subagent indicators are not shown. Workspace rename, delete, and move are available from each workspace row's inline `⋯` menu, and adding a workspace calls the Host directory picker directly. The category file is loaded once per page; edits from another window are not merged, and the last completed save wins. Disabling or removing the bundle restores the shipped browser; the state file remains.
