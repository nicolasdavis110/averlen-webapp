import test from 'node:test';
import assert from 'node:assert/strict';
import { contextFor, forgetConversation, MAX_HISTORY, MAX_TURNS, IDLE_MS } from './conversation.js';

test('history is a bounded chronological window regardless of phrasing', () => {
  const turns = Array.from({ length: MAX_TURNS }, (_, i) => ({
    question: 'Question ' + i, answer: 'private', warnings: ['private'], context: 'private',
  }));
  assert.equal(MAX_TURNS, 20);
  assert.equal(MAX_HISTORY, 4);
  assert.equal(IDLE_MS, 15 * 60 * 1000);
  assert.deepEqual(contextFor([]), []);
  for (const text of ['The other payer?', 'How much was the second largest one then?', 'What was the real number again?', 'Change of topic. What is APR?']) {
    assert.deepEqual(contextFor(turns, text), ['Question 16', 'Question 17', 'Question 18', 'Question 19']);
  }
});

test('short replies preserve the initial subject and all intervening questions', () => {
  const questions = ['October receipts from the East client only?', 'What were they paying me in September?'];
  const turns = questions.map(question => ({ question, answer: 'private' }));
  assert.deepEqual(contextFor(turns, 'September versus October difference on that one?'), questions);
  assert.deepEqual(contextFor([...turns, {question:{answer:'private'}}]), questions);
});

test('clearing removes the transcript, context, outcome, drafts, warnings and idle deadline', () => {
  const state = {
    turns: [{answer:'private'}], laid: {answer:'private'}, expires:100,
    question:'private', draft:'private', editQuestion:'private', warnings:['private'], context:'private',
    answer:'private', details:['private'], outcome:'clarify', revision:'current',
  };
  forgetConversation(state);
  assert.equal(state.expires, 0);
  assert.equal(state.outcome, '');
  assert.equal(state.context, '');
  assert.ok(!JSON.stringify(state).includes('private'));
  assert.equal(state.revision, 'current');
  assert.deepEqual(contextFor(state.turns), []);
});

test('length preference survives a topic switch, yields to details and clears with the session',async()=>{
  const {replyOptions}=await import('./conversation.js');
  const state={turns:[]};
  const ask=question=>{
    const options=replyOptions(state.turns,question);
    state.turns.push({question,answer:'private',preferBrief:options.preferBrief});
    return options;
  };
  assert.equal(ask('Just the total').brief,true);
  assert.deepEqual(ask('Just the numbers for October please.'),{brief:true,preferBrief:false});
  assert.equal(ask('Just the figures, thanks').brief,true);
  assert.equal(ask('What about March?').brief,false);
  assert.equal(ask('Keep your replies short.').concise,true);
  assert.equal(ask('Different topic. How much came in?').concise,true);
  assert.equal(ask('Show me the math please').brief,false);
  assert.equal(ask('And April?').concise,true);
  assert.equal(ask('Full replies please').brief,false);
  assert.equal(ask('For this one only, be brief.').concise,true);
  assert.equal(ask('How about May?').brief,false);
  forgetConversation(state);
  assert.deepEqual(ask('Hello'),{preferBrief:false,brief:false});
});

test('short explanations keep their prose and explicit numbers only lasts one turn',async()=>{
  const {replyOptions}=await import('./conversation.js');
  const turns=[{preferBrief:true,question:'Keep it short.'}];
  for(const question of ['What does that mean for me?', 'Can I afford a new car?', 'In one sentence.']){
    const opts=replyOptions(turns,question);
    assert.equal(opts.brief,false);
    assert.equal(opts.concise,true);
  }
  for(const text of ['Numbers only','Just the figures','No commentary']){
    const once=replyOptions([],text);
    assert.equal(once.brief,true);
    assert.equal(replyOptions([once],'What does this mean?').brief,false);
  }
});
