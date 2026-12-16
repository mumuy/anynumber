import {toFixed,toFormat,toChineseExpression} from './method/format.js';
import {doAction,doCompare} from './method/core.js';
import {parser} from './method/parser.js';

export default {
    value: null,
    init:function(expression){
        this.value = parser(expression.toString());
    },
    add(value){
        this.value = doAction(this.value,'+',value);
        return this;
    },
    subtract(value){
        this.value = doAction(this.value,'-',value);
        return this;
    },
    multiply(value){
        this.value = doAction(this.value,'*',value);
        return this;
    },
    divide(value,fixed){
        this.value = doAction(this.value,'/',value);
        return fixed?toFixed(this.value,fixed):this;
    },
    mod(value){
        this.value = doAction(this.value,'%',value);
        return this;
    },
    sqrt(){
        let str = this.value.toString();
        if(str.charAt(0)=='-'){               // 负数开方
            this.value = 'NaN';
            return this;
        }
        let scale = 32;                        // 保留 32 位小数
        let parts = str.split('.');
        let int = parts[0]===''?'0':parts[0];
        let frac = ((parts[1]||'')+'0'.repeat(scale*2)).slice(0,scale*2);
        let scaled = BigInt(int+frac);         // 放大 10^(2*scale) 后开方
        if(scaled===0n){
            this.value = '0';
            return this;
        }
        let x = scaled, y = (x+1n)/2n;         // 牛顿迭代求整数平方根
        while(y<x){ x = y; y = (x+scaled/x)/2n; }
        let digits = x.toString().padStart(scale+1,'0');
        let result = digits.slice(0,digits.length-scale)+'.'+digits.slice(digits.length-scale);
        this.value = result.replace(/^0+/,'').replace(/(?<=\.\d*)0*$/,'').replace(/\.0*$/,'').replace(/^\./,'0.')||'0';
        return this;
    },
    pow(value){
        this.value = doAction(this.value,'**',value.toString());
        return this;
    },
    compare(value){
        return doCompare(this.value,value);
    },
    equals(value){
        return doCompare(this.value,value)===0;
    },
    greater(value){
        return doCompare(this.value,value)===1;
    },
    less(value){
        return doCompare(this.value,value)===-1;
    },
    greaterOrEquals(value){
        return doCompare(this.value,value)>=0;
    },
    lessOrEquals(value){
        return doCompare(this.value,value)<=0;
    },
    toFormat(fixed){
        return toFormat(this.value,fixed);
    },
    toExponential(fixed){
        return this.toNumber().toExponential(fixed);
    },
    toFixed(fixed){
        return toFixed(this.value,fixed);
    },
    toChineseExpression(){
        return toChineseExpression(this.value);
    },
    toString(){
        return this.value;
    },
    toNumber(){
        return +this.value;
    }
}
