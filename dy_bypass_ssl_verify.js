// 基于某音40.4.0 400401
function onLoad(soName, callback) {
    var module = Process.findModuleByName(soName);
    if (module) {
        callback();
        return;
    }
    var timer = setInterval(function () {
        var m = Process.findModuleByName(soName);
        if (m) {
            clearInterval(timer);
            callback();
        }
    }, 200);
}

// frida 17 兼容
function getExport(soName, name) {
    var mod = Process.findModuleByName(soName);
    if (mod == null) {
        return null;
    }
    return mod.findExportByName(name);
}

function hookVerify(soName) {
    var customVerify = getExport(soName, 'SSL_CTX_set_custom_verify');
    if (customVerify != null) {
        console.log('[+] hook SSL_CTX_set_custom_verify @ ' + customVerify);
        Interceptor.attach(customVerify, {
            onEnter: function (args) {
                if (args[2] != null && !args[2].isNull()) {
                    Interceptor.attach(args[2], {
                        onLeave: function (retval) {
                            if (retval.toInt32() > 0) {
                                retval.replace(0x0);
                                console.log('[+] custom_verify 回调已改为通过 (0)');
                            }
                        }
                    });
                }
            }
        });
    } else {
        console.log('[-] 未找到 SSL_CTX_set_custom_verify');
    }

    var sslCustomVerify = getExport(soName, 'SSL_set_custom_verify');
    if (sslCustomVerify != null) {
        console.log('[+] hook SSL_set_custom_verify @ ' + sslCustomVerify);
        Interceptor.attach(sslCustomVerify, {
            onEnter: function (args) {
                if (args[2] != null && !args[2].isNull()) {
                    Interceptor.attach(args[2], {
                        onLeave: function (retval) {
                            if (retval.toInt32() > 0) {
                                retval.replace(0x0);
                                console.log('[+] SSL_set_custom_verify 回调已改为通过 (0)');
                            }
                        }
                    });
                }
            }
        });
    }

    var ctxSetVerify = getExport(soName, 'SSL_CTX_set_verify');
    if (ctxSetVerify != null) {
        console.log('[+] hook SSL_CTX_set_verify @ ' + ctxSetVerify);
        Interceptor.attach(ctxSetVerify, {
            onEnter: function (args) {
                args[1].replace(0x0);
                console.log('[+] SSL_CTX_set_verify 模式已改为 NONE');
            }
        });
    }

    var sslSetVerify = getExport(soName, 'SSL_set_verify');
    if (sslSetVerify != null) {
        console.log('[+] hook SSL_set_verify @ ' + sslSetVerify);
        Interceptor.attach(sslSetVerify, {
            onEnter: function (args) {
                args[1].replace(0x0);
                console.log('[+] SSL_set_verify 模式已改为 NONE');
            }
        });
    }

    var getVerifyResult = getExport(soName, 'SSL_get_verify_result');
    if (getVerifyResult != null) {
        console.log('[+] hook SSL_get_verify_result @ ' + getVerifyResult);
        var count = 0;
        Interceptor.attach(getVerifyResult, {
            onLeave: function (retval) {
                retval.replace(0x0);
                count++;
                if (count <= 3) {
                    console.log('[+] SSL_get_verify_result 已改为 0 (第 ' + count + ' 次)');
                }
            }
        });
    }
}

onLoad('libttboringssl.so', function () {
    console.log('[+] libttboringssl.so 已加载');
    hookVerify('libttboringssl.so');
});
