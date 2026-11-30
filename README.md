# Scripting Scripts

适用于 iOS [Scripting](https://scripting.fun/) 的脚本与桌面小组件合集。每个项目独立存放。

| 项目 | 功能 | 数据来源 |
| --- | --- | --- |
| [ScriptingHub](ScriptingHub/) | 搜索、浏览和导入社区插件，支持最新／热门小组件 | [Scripting 插件中心](https://scripting.roayc.com/) |
| [Surge Module Hub](Surge%20Module%20Hub/) | 搜索和筛选 Surge 模块、查看模块详情，支持最新／热门小组件 | [Surge 模块收集站](https://surge.roayc.com/) |

## 使用

将对应项目目录导入 Scripting 后，运行脚本进入目录。添加 Scripting 桌面小组件，编辑并选中对应脚本；参数填 `热门` 可切换热门榜。

两个脚本从各自网站的公开接口读取数据。它们不会自动安装目录中的第三方脚本或模块，安装前都会弹窗确认来源。

## 样式

两个脚本的界面跟各自网站保持一致，日间和夜间跟随系统自动切换：

- **ScriptingHub**：取自 [scripting.roayc.com](https://scripting.roayc.com/) 的默认主题，浅灰底、白色圆角卡片、苹果蓝，横幅标题和说明读取网站“站点配置”里的文案。
- **Surge Module Hub**：取自 [surge.roayc.com](https://surge.roayc.com/)，淡紫底（夜间深色）、等宽字体、彩色渐变的“Surge”标题、分类色图标底、模块成分条和浅蓝“安装”按钮；有官方图标的模块显示图标。

各目录下的 `assets/logo.png` 是对应网站的标志，导入时要连同整个目录一起导入。
