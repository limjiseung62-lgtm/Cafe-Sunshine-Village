import{installLoadingHelp}from'./adapters.mjs';
import{commonTransactionOpen}from'../game/commonLearningTransaction.js';
const config={"game":"cafe-native","name":"다시, 햇살마을","art":"assets/story/runtime/street-closed.webp","artAlt":"햇살마을 첫 골목 삽화","rules":["정답을 맞히면 해금된 각 메뉴의 재고가 보관 한도 안에서 채워져요.","오답은 해설을 읽고 쌍둥이 문제로 다시 도전해요."],"hostSelector":"body","helpSelector":"#session-menu","helpTriggerSelector":"#session-menu > summary"};
config.isNativeQuestionPending=()=>commonTransactionOpen;
config.art=new URL('../'+config.art,import.meta.url).href;
installLoadingHelp(config);
