# r365 스펙 트리 해석기 (화면 연결 전)
- spec_tree.js: card(메이커, 품번, 품명) → 사양 카드. ready(card), key(card)=대체 묶음 열쇠. 못 읽은 값은 비움.
- node test_spec_tree.js / node run_catalog.js (카탈로그 품번은 /mnt/project-files/knowledge/parts/)
- 나사 코드 01~04 는 R 로 읽음(카탈로그 표로 확인 전). 재질·압력·치수는 품번에 없어 비교 안 함.
