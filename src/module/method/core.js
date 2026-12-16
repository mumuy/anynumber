// 底层公共模块：数值解析与四则运算的共用基础函数
// 这些函数互相调用，集中在同一模块内以消除跨模块循环依赖

// 科学计数法转自然
export function toValueString(number){
    let match = number.toString().match(/([\+\-]?\d*\.\d*|[\+\-]?\d*)e([\+\-]?\d*\.\d*|[\+\-]?\d*)/);
    let nPart = BigInt(1);
    let ePart = BigInt(1);
    if(match){
        nPart = match[1];
        let n = Math.abs(Math.trunc(+match[2]));
        if(n>1e6){                   // 指数过大，避免数组/字符串溢出
            return number.toString();
        }
        if(+match[2]>0){
            ePart = '1'+'0'.repeat(n);
        }else if(+match[2]<0){
            ePart = doAction('1','/',BigInt('1'+'0'.repeat(n)));
        }
        return doAction(nPart,'*',ePart);
    }
    return number.toString();
};

// 小数转整数表达
export function getObject(number){
    let value = toValueString(number).replace(/^-/,'');
    let isNegative = toValueString(number).indexOf('-')==0;
    let length = value.length;
    let index = value.indexOf('.');
    let t = index>-1?length - index - 1:0;
    value = value.replace('.','');
    return {
        'value':BigInt((isNegative?'-':'')+value),
        'time':BigInt('1'+(new Array(t).fill('0').join('')))
    };
};

// 获取两数的公倍数
export function getGroup(number1,number2){
    let object1 = getObject(number1);
    let object2 = getObject(number2);
    let time = object1.time*object2.time;
    let value1 = object1.value*object2.time;
    let value2 = object2.value*object1.time;
    return {
        'value1':value1,
        'value2':value2,
        'time1':object2.time,
        'time2':object1.time,
        'time':time
    };
};

// 判断是否为合法数值表达
function isNumber(str){
    return /^-?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(str.toString().trim());
}

// 数值比较：大于返回1，小于返回-1，相等返回0，非法输入返回NaN
export function doCompare(number1,number2){
    if(!isNumber(number1)||!isNumber(number2)){ return NaN; }
    let group = getGroup(number1,number2);
    if(group.value1>group.value2){ return 1; }
    if(group.value1<group.value2){ return -1; }
    return 0;
}

// 精确度调整
export function toFixed(number,fixed){
    fixed = Math.max(0,fixed);
    let isNegative = number.toString().charAt(0)=='-';
    let value = number.toString().replace(/^-/,'');        // 按绝对值处理，符号最后补回
    let zero = new Array(fixed).fill('0').join('');
    value += value.includes('.')?zero:'.'+zero;
    let index = value.indexOf('.')+fixed;
    let digit = +value.charAt(index+1);
    value = value.slice(0,index+1);
    if(digit>=5){                                          // 对绝对值四舍五入进位
        let other = fixed===0?'1':'0.'+zero.slice(1)+'1';  // fixed=0 时进位增量应为 1
        value = doAction(value,'+',other);
    }
    value = value.replace(/\.$/,'');                       // 去掉 fixed=0 时残留的小数点
    if(fixed>0){                                           // 补齐定长小数位，与原生 toFixed 一致
        let parts = value.split('.');
        value = parts[0]+'.'+((parts[1]||'')+'0'.repeat(fixed)).slice(0,fixed);
    }
    if(value.replace(/[^1-9]/g,'')===''){ isNegative = false; }  // 结果为 0 不保留负号
    return (isNegative?'-':'')+value;
}

// 四则混合运算
export function doAction(number1,action,number2){
    if(!isNumber(number1)||!isNumber(number2)){ return 'NaN'; }   // 非法输入统一返回 'NaN'
    let object = null;
    let time = 1;
    let length = 1;
    if(action=='**'){
        let exp = +number2;
        if(Number.isInteger(exp)){          // 整数次幂用循环乘法保证精度
            if(exp<0){
                return doAction('1','/',doAction(number1,'**',(-exp).toString()));
            }
            let result = '1';
            for(let i=0;i<exp;i++){
                result = doAction(result,'*',number1);
            }
            return result;
        }
        object = getObject(number1**number2);   // 非整数次幂回退原生
        length = (object.time.toString().length - 1);
        time = object.time;
    }else if(action=='%'){
        let isNegative = number1.toString().charAt(0)=='-';   // 符号跟随被除数，与原生 % 一致
        let abs1 = number1.toString().replace(/^-/,'');
        let abs2 = number2.toString().replace(/^-/,'');
        if(abs2.replace(/[^1-9]/g,'')===''){                 // 除数为 0
            return 'NaN';
        }
        let quotient = doAction(abs1,'/',abs2).split('.')[0]; // 截断取整
        let maxNumber = doAction(quotient,'*',abs2);
        let diff = doAction(abs1,'-',maxNumber);
        return (isNegative&&diff!='0'?'-':'')+diff;
    }else if(['+','-','*','/'].includes(action)){
        let group = getGroup(number1,number2);
        length = (group.time.toString().length - 1);
        if(action=='+'){
            object = getObject(group.value1+group.value2);
            time = group.time;
        }else if(action=='-'){
            object = getObject(group.value1-group.value2);
            time = group.time;
        }else if(action=='*'){
            object = getObject(group.value1*group.value2);
            time = group.time*group.time;
        }else if(action=='/'){
            if(group.value2===0n){                           // 除数为 0
                return 'NaN';
            }
            let max = BigInt('1'+(new Array(36+length).fill('0').join('')));
            object = getObject(group.value1*max/group.value2);
            time = max;
        }
    }else{
        return 'NaN';
    }
    let value = object.value.toString().replace(/^-/,'');
    let isNegative = object.value.toString().indexOf('-')==0;
    let resultArray = (new Array(36+length)).fill('0').concat(value.split(''));
    let index = resultArray.length - (time.toString().length - 1);;
    resultArray.splice(index,0,'.');
    let result = toFixed(resultArray.join(''),32).replace(/^0+/,'').replace(/(?<=\.\d*)0*$/,'').replace(/\.0*$/,'').replace(/^\./,'0.')||'0';
    return (isNegative?'-':'')+result;
};
