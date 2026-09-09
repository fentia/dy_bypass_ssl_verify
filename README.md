# dy\_bypass\_ssl\_verify

基于 Frida 绕过某音 App 的 HTTPS 证书校验（SSL Pinning），配合抓包工具抓取明文流量，仅用于授权的安全测试与学习

分析与脚本验证基于**某音 40.4.0（版本号 400401）**

## 背景

某音的网络栈是 Cronet（`libsscronet.so`），其 TLS 层使用自研 BoringSSL（`libttboringssl.so`），证书固定通过 `SSL_CTX_set_custom_verify` 实现

在实验的 **40.4.0** 版本下，该函数的实现定义`libttboringssl.so`中，`libsscronet.so` 作为调用方（动态符号表中为导入符号 SHN\_UNDEF）

## 特性

五层 hook，覆盖主要证书校验路径，多层覆盖用于适配不同网络请求路径
| # | Hook 函数                     | 手段                                    |
| - | --------------------------- | ------------------------------------- |
| 1 | `SSL_CTX_set_custom_verify` | 自定义校验回调返回值改为 0（校验通过）                  |
| 2 | `SSL_set_custom_verify`     | 同上，SSL 实例级                            |
| 3 | `SSL_CTX_set_verify`        | verify mode 参数改为 `SSL_VERIFY_NONE`(0) |
| 4 | `SSL_set_verify`            | 同上，SSL 实例级                            |
| 5 | `SSL_get_verify_result`     | 返回值改为 `X509_V_OK`(0)                  |

## 环境要求
* 已 root 的 Android 设备
* Frida 17.x：电脑端 `frida-tools` 与手机端 `frida-server` 版本必须一致
* 电脑与手机处于同一局域网

## 使用方法



```
# 1.手机端启动 frida-server
adb shell "su -c '/data/local/tmp/frida-server &'"

# 2.电脑端验证连接

frida-ps -U

\# 3.脚本注入

frida -U -f com.ss.android.ugc.aweme -l dy_bypass_ssl_verify.js --runtime=v8
```

控制台出现如下日志即表示 hook 生效：


```
[+] libttboringssl.so 已加载
[+] hook SSL_CTX_set_custom_verify @ 0x...
[+] hook SSL_set_custom_verify @ 0x...
[+] hook SSL_CTX_set_verify @ 0x..
[+] hook SSL_set_verify @ 0x...
[+] hook SSL_get_verify_result @ 0x...
[+] custom_verify 回调已改为通过 (0)
...
```

之后运行抓包工具，手机设置代理指向电脑并安装信任 CA 证书，即可看到解密的 HTTPS 明文流量



## 免责声明

本脚本仅用于安全研究、学习以及**已获明确授权**的应用安全测试。未经授权绕过他人应用的证书校验并抓取、解析其流量可能违反相关法律法规，请自行确认使用边界，使用者承担全部责任！
