import { strict as assert } from 'node:assert'
import { merge } from '../app/dav.ts'
const a = {id:'a',title:'A',type:3,parent:'',note:'',date:'',tone:0}
const b = {...a,id:'b'}
const edited = {...a,title:'edited'}
const fail = () => assert.fail('unexpected conflict')
const first = merge([], [a], [b], fail)
assert.deepEqual(first,[b,a])
assert.deepEqual(merge(first, first, first, fail), first)
assert.deepEqual(merge([a],[edited],[a,b],fail),[edited,b])
assert.deepEqual(merge([a],[a],[],fail),[])
assert.deepEqual(merge([a],[],[a],fail),[])
assert.deepEqual(merge([a],[],[edited],(_,remote)=>remote),[edited])
assert.deepEqual(merge([a],[edited],[{...a,title:'remote'}],local=>local),[edited])
assert.throws(()=>merge([],[],[a,a],fail))
assert.throws(()=>merge([],[],[{}],fail))
