# Scripting Scripts

适用于 iOS [Scripting](https://scripting.fun/) 的脚本与桌面小组件合集。每个项目独立存放。

| 项目 | 功能 | 数据来源 |
| --- | --- | --- |
| [ScriptingHub](ScriptingHub/) | 搜索、浏览和导入社区插件，支持最新／热门小组件 | [Scripting 插件中心](https://scripting.roayc.com/) |
| [Surge Module Hub](Surge%20Module%20Hub/) | 搜索和筛选 Surge 模块、查看模块详情，支持最新／热门小组件 | [Surge 模块收集站](https://surge.roayc.com/) |

## 安装

在装了 Scripting 的 iPhone 或 iPad 上点下面的链接，App 里确认即可：

- [安装 ScriptingHub](https://scripting.fun/import_scripts?urls=%5B%22https%3A%2F%2Fgithub.com%2FRoaycL%2Fscripting-scripts%2Ftree%2Fmain%2FScriptingHub%22%5D)
- [安装 Surge Module Hub](https://scripting.fun/import_scripts?urls=%5B%22https%3A%2F%2Fgithub.com%2FRoaycL%2Fscripting-scripts%2Ftree%2Fmain%2FSurge%2520Module%2520Hub%22%5D)

这样装的是“远程脚本”，Scripting 会记住来源地址。在脚本设置的“远程资源”里打开自动更新，以后仓库更新时会自动同步，不用重新导入。

链接打不开时，在 Scripting 里选“导入远程脚本”，粘贴对应地址：

```
https://github.com/RoaycL/scripting-scripts/tree/main/ScriptingHub
https://github.com/RoaycL/scripting-scripts/tree/main/Surge%20Module%20Hub
```

## 使用

运行脚本进入目录。

- **ScriptingHub**：右上角“投稿”可以粘贴插件链接，先读取名称、作者、版本和是否已收录，确认后提交到插件中心。
- **Surge Module Hub**：默认按分类分组浏览（和网站一样），点模块从底部弹出详情；排序可选最新、热门、最近更新和名称。
- **小组件**：中号和大号小组件点某一行，直接打开那个插件或模块的详情；点底栏打开列表。小号小组件点击打开显示的那一个。添加 Scripting 桌面小组件，编辑并选中对应脚本；参数填 `热门` 可切换热门榜。

两个脚本从各自网站的公开接口读取数据。它们不会自动安装目录中的第三方脚本或模块，安装前都会弹窗确认来源。

## 样式

两个脚本的界面跟各自网站保持一致，日间和夜间跟随系统自动切换：

- **ScriptingHub**：取自 [scripting.roayc.com](https://scripting.roayc.com/) 的默认主题，浅灰底、白色圆角卡片、苹果蓝，横幅标题和说明读取网站“站点配置”里的文案。
- **Surge Module Hub**：取自 [surge.roayc.com](https://surge.roayc.com/)，淡紫底（夜间深色）、等宽字体、彩色渐变的“Surge”标题、分类色图标底、模块成分条和浅蓝“安装”按钮；有官方图标的模块显示图标。

各目录下的 `assets/logo.png` 是对应网站的标志，手动导入时要连同整个目录一起导入（用上面的链接安装会自动带上）。

## 网络和统计

- 打开脚本时读取网站的完整目录，离线时用上次的缓存。
- 桌面小组件只读取网站专门给小组件的精简列表（插件中心 `/api/plugins/widget`，Surge 站 `/api/widget`），每次只有几 KB；网站暂时没有这个接口时自动退回完整目录。
- 在脚本里确认安装后，会像网站上的“安装”按钮一样给该插件或模块记一次安装次数，网站和脚本里的热门榜因此更准。
