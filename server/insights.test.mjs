import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeTransactions, formatInsights } from './insights.mjs';
const t=(type,category,amount)=>({type,category,amount,date:'2026-12-01'});
test('accurate totals and ranked expense categories',()=>{const s=summarizeTransactions([t('income','Salary',1000),t('expense','Food',200),t('expense','Travel',50),t('expense','Food',20)]);assert.equal(s.balance,730);assert.equal(s.expenses,270);assert.equal(s.categories[0].name,'Food');assert.equal(s.categories[0].amount,220)});
test('decimal totals avoid binary floating point drift',()=>{assert.equal(summarizeTransactions([t('expense','Food',0.1),t('expense','Food',0.2)]).expenses,0.3)});
test('zero expense is handled without division by zero',()=>{const s=summarizeTransactions([t('income','Salary',50),t('expense','Food',0)]);assert.equal(s.categories[0].share,0);assert.match(formatInsights([t('income','Salary',50)]),/not AI-generated/)});
test('invalid amounts rejected',()=>assert.throws(()=>summarizeTransactions([t('expense','Food',-1)]),TypeError));
