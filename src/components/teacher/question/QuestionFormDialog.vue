<template>
  <q-dialog :model-value="modelValue" persistent @update:model-value="handleDialogModelUpdate">
    <q-card class="question-form-dialog">
      <!-- =========================
           Header
      ========================== -->
      <q-card-section class="question-form-dialog__header">
        <div>
          <div class="question-form-dialog__title">
            {{ dialogTitle }}
          </div>

          <div class="question-form-dialog__subtitle">
            設定題目內容、Bloom 分類、關聯知識卡與標準答案
          </div>
        </div>

        <q-btn flat round dense icon="close" :disable="submitting" @click="closeDialog" />
      </q-card-section>

      <q-separator />

      <!-- =========================
           Content
      ========================== -->
      <q-card-section class="question-form-dialog__content">
        <q-banner v-if="displayError" rounded class="bg-red-1 text-negative q-mb-md">
          {{ displayError }}
        </q-banner>

        <q-form ref="formRef" class="question-form-dialog__form" @submit.prevent="submitForm">
          <!-- =========================
               基本資料
          ========================== -->
          <section class="question-form-dialog__section">
            <div class="question-form-dialog__section-header">
              <div>
                <div class="question-form-dialog__section-title">基本資料</div>

                <div class="question-form-dialog__section-description">
                  設定題目名稱、題型與實際題目內容。
                </div>
              </div>
            </div>

            <div class="question-form-dialog__grid">
              <!-- 題目名稱 -->
              <q-input
                v-model="form.title"
                outlined
                label="題目名稱 *"
                :disable="submitting"
                :rules="[requiredTextRule]"
                lazy-rules
              />

              <!-- 題型 -->
              <q-select
                v-model="form.type"
                outlined
                label="題型 *"
                :options="questionTypeOptions"
                option-value="value"
                option-label="label"
                emit-value
                map-options
                behavior="menu"
                :disable="submitting"
                @update:model-value="handleTypeChange"
              />

              <!-- 填空題：題幹也使用 CodeMirror，保留程式碼格式與換行 -->
              <div v-if="form.type === 'fill'" class="question-form-dialog__full">
                <div class="text-subtitle2 q-mb-xs">填空題題目 *</div>

                <div class="text-caption text-grey-7 q-mb-sm">
                  請在要作答的位置使用（1）、（2）標示空格。
                </div>

                <CodeEditor
                  v-model="form.question_content"
                  theme="teacher"
                  :disabled="submitting"
                />
              </div>

              <!-- 除錯題：使用 CodeMirror 編輯完整錯誤程式碼 -->
              <div v-else-if="form.type === 'debug'" class="question-form-dialog__full">
                <div class="text-subtitle2 q-mb-xs">待除錯程式碼 *</div>

                <div class="text-caption text-grey-7 q-mb-sm">
                  行號會直接對應下方「錯誤行號」，請在設定答案後避免再插入或刪除前面的程式行。
                </div>

                <CodeEditor
                  v-model="form.question_content"
                  theme="teacher"
                  :disabled="submitting"
                />
              </div>

              <!-- 程式解讀題：提問文字 + CodeMirror 程式碼 -->
              <div
                v-else-if="form.type === 'interpret'"
                class="question-form-dialog__full question-form-dialog__interpret-editor"
              >
                <q-input
                  v-model="form.interpret_prompt"
                  outlined
                  type="textarea"
                  autogrow
                  label="提問方式 *"
                  hint="例如：請判斷並說明下列程式最後會輸出什麼結果。"
                  :disable="submitting"
                  :rules="[requiredTextRule]"
                  lazy-rules
                />

                <div>
                  <div class="text-subtitle2 q-mb-xs">待解讀程式碼 *</div>

                  <div class="text-caption text-grey-7 q-mb-sm">
                    學生作答時會以 CodeMirror 顯示這段程式碼。
                  </div>

                  <CodeEditor
                    v-model="form.interpret_code"
                    theme="teacher"
                    :disabled="submitting"
                  />
                </div>
              </div>

              <!-- 其他題型：維持一般文字輸入 -->
              <q-input
                v-else
                v-model="form.question_content"
                outlined
                type="textarea"
                label="題目內容 *"
                class="question-form-dialog__full"
                :disable="submitting"
                :rules="[requiredTextRule]"
                lazy-rules
              />
            </div>
          </section>

          <!-- =========================
               Choice / True False
          ========================== -->
          <section v-if="isOptionType" class="question-form-dialog__section">
            <div class="question-form-dialog__section-header">
              <div>
                <div class="question-form-dialog__section-title">
                  {{ optionSectionTitle }}
                </div>

                <div class="question-form-dialog__section-description">
                  選擇正確答案後，正解的 SOLO 依 Bloom 自動帶入（B11 為 S2、其他為 S3），其他選項為
                  S1，可再自行調整；學生選哪個選項，就記錄該選項的 SOLO。
                </div>
              </div>

              <q-btn
                v-if="form.type === 'choice'"
                flat
                color="blue"
                icon="add"
                label="新增選項"
                :disable="submitting"
                @click="addOption"
              />
            </div>

            <div class="question-form-dialog__option-list">
              <div
                v-for="(option, index) in form.options"
                :key="index"
                class="question-form-dialog__option"
              >
                <div class="question-form-dialog__option-answer">
                  <q-radio
                    v-model="correctOptionIndex"
                    :val="index"
                    color="blue"
                    :disable="submitting"
                  />

                  <span>正確答案</span>
                </div>

                <div class="question-form-dialog__option-fields">
                  <q-input
                    v-model="option.title"
                    outlined
                    dense
                    :label="`選項 ${index + 1} *`"
                    :disable="submitting"
                    :rules="[requiredTextRule]"
                    lazy-rules
                  />

                  <q-input
                    v-model="option.description"
                    outlined
                    dense
                    label="選項說明（選填）"
                    :disable="submitting"
                  />

                  <q-select
                    v-model.number="option.solo"
                    outlined
                    dense
                    label="SOLO 編碼 *"
                    :options="soloOptions"
                    option-value="value"
                    option-label="label"
                    emit-value
                    map-options
                    :loading="solosLoading"
                    :disable="submitting || solos.length === 0"
                    :rules="[requiredSelectRule]"
                    lazy-rules
                  />
                </div>

                <q-btn
                  v-if="form.type === 'choice' && form.options.length > 2"
                  flat
                  round
                  dense
                  icon="delete"
                  color="negative"
                  :disable="submitting"
                  @click="removeOption(index)"
                >
                  <q-tooltip>刪除選項</q-tooltip>
                </q-btn>
              </div>
            </div>
          </section>

          <!-- =========================
               Fill
          ========================== -->
          <section v-if="form.type === 'fill'" class="question-form-dialog__section">
            <div class="question-form-dialog__section-header">
              <div>
                <div class="question-form-dialog__section-title">標準答案</div>

                <div class="question-form-dialog__section-description">
                  依題幹中的（1）、（2）順序設定答案與 SOLO；SOLO 依 Bloom 自動帶入（B11 為
                  S2、其他為 S3），可再自行調整。該格答對記錄設定的 SOLO，答錯一律為
                  S1。同一格可以再加上其他也算對的答案字串。
                </div>
              </div>

              <q-btn
                flat
                color="blue"
                icon="add"
                label="新增答案"
                :disable="submitting"
                @click="addSubAnswer"
              />
            </div>

            <div class="question-form-dialog__sub-answer-list">
              <div
                v-for="(item, index) in form.sub_answers"
                :key="index"
                class="question-form-dialog__sub-answer"
              >
                <div class="question-form-dialog__sub-answer-number">
                  {{ index + 1 }}
                </div>

                <div class="question-form-dialog__sub-answer-fields">
                  <q-input
                    v-model="item.answer"
                    outlined
                    :label="`標準答案 ${index + 1} *`"
                    :disable="submitting"
                    :rules="[requiredTextRule]"
                    lazy-rules
                  />

                  <div class="question-form-dialog__full">
                    <div
                      v-for="(extra, extraIndex) in item.accepted_answers"
                      :key="extraIndex"
                      class="row items-center q-gutter-sm q-mb-sm"
                    >
                      <q-input
                        v-model="item.accepted_answers[extraIndex]"
                        class="col"
                        outlined
                        :label="`也可以接受 ${extraIndex + 1}`"
                        hint="另一種寫法，對到任一個就算這格正確"
                        :disable="submitting"
                      />

                      <q-btn
                        flat
                        round
                        dense
                        icon="close"
                        color="grey-7"
                        :disable="submitting"
                        @click="removeAcceptedAnswer(item, extraIndex)"
                      />
                    </div>

                    <q-btn
                      flat
                      dense
                      no-caps
                      color="blue"
                      icon="add"
                      label="加上其他答案"
                      :disable="submitting"
                      @click="addAcceptedAnswer(item)"
                    />
                  </div>

                  <q-select
                    v-model.number="item.solo"
                    outlined
                    label="SOLO 編碼 *"
                    :options="soloOptions"
                    option-value="value"
                    option-label="label"
                    emit-value
                    map-options
                    :loading="solosLoading"
                    :disable="submitting || solos.length === 0"
                    :rules="[requiredSelectRule]"
                    lazy-rules
                  />

                  <q-input
                    v-model="item.description"
                    outlined
                    type="textarea"
                    label="答案說明（選填）"
                    :disable="submitting"
                  />
                </div>

                <q-btn
                  v-if="form.sub_answers.length > 1"
                  flat
                  round
                  dense
                  icon="delete"
                  color="negative"
                  :disable="submitting"
                  @click="removeSubAnswer(index)"
                >
                  <q-tooltip>刪除答案</q-tooltip>
                </q-btn>
              </div>
            </div>
          </section>

          <!-- =========================
               Interpret
          ========================== -->
          <section v-if="form.type === 'interpret'" class="question-form-dialog__section">
            <div class="question-form-dialog__section-header">
              <div>
                <div class="question-form-dialog__section-title">標準解讀答案</div>

                <div class="question-form-dialog__section-description">
                  程式解讀題固定只有一個答案，用來評估學生對程式執行結果的判斷、推演與解釋能力。
                </div>
              </div>
            </div>

            <div class="question-form-dialog__interpret-answer">
              <q-input
                v-model="form.interpret_answer"
                outlined
                type="textarea"
                autogrow
                label="標準答案 *"
                hint="填寫此程式執行後的結果，或完整的推演與解釋。"
                :disable="submitting"
                :rules="[requiredTextRule]"
                lazy-rules
              />

              <q-select
                v-model.number="form.interpret_solo"
                outlined
                label="SOLO 編碼 *"
                hint="全對時記錄這個層級，預設 S4，可再自行調整。"
                :options="soloOptions"
                option-value="value"
                option-label="label"
                emit-value
                map-options
                :loading="solosLoading"
                :disable="submitting || solos.length === 0"
                :rules="[requiredSelectRule]"
                lazy-rules
              />

              <q-input
                v-model="form.interpret_answer_description"
                outlined
                type="textarea"
                autogrow
                label="答案說明（選填）"
                hint="作答完成後可提供給學生的解釋。"
                :disable="submitting"
              />
            </div>
          </section>

          <!-- =========================
     Debug
========================== -->
          <section v-if="form.type === 'debug'" class="question-form-dialog__section">
            <div class="question-form-dialog__section-header">
              <div>
                <div class="question-form-dialog__section-title">錯誤行與標準修正</div>

                <div class="question-form-dialog__section-description">
                  題目內容請放完整的錯誤程式碼；這裡只填「錯誤行號、修正後程式碼、SOLO、錯誤原因」。同一行可以再加上其他也算對的修正字串。全對時整題取各錯誤行最高的
                  SOLO。
                </div>
              </div>

              <q-btn
                flat
                color="blue"
                icon="add"
                label="新增錯誤行"
                :disable="submitting"
                @click="addSubAnswer"
              />
            </div>

            <div class="question-form-dialog__sub-answer-list">
              <div
                v-for="(item, index) in form.sub_answers"
                :key="index"
                class="question-form-dialog__sub-answer question-form-dialog__sub-answer--debug"
              >
                <div class="question-form-dialog__sub-answer-number">
                  {{ index + 1 }}
                </div>

                <div class="question-form-dialog__debug-fields">
                  <q-input
                    v-model.number="item.sub_id"
                    outlined
                    type="number"
                    min="1"
                    label="錯誤行號 *"
                    hint="例如：第 4 行有錯就輸入 4"
                    :disable="submitting"
                    :rules="[positiveIntegerRule]"
                    lazy-rules
                  />

                  <q-input
                    v-model="item.answer"
                    outlined
                    label="修正後程式碼 *"
                    :disable="submitting"
                    :rules="[requiredTextRule]"
                    lazy-rules
                  />

                  <q-select
                    v-model.number="item.solo"
                    outlined
                    label="SOLO 編碼 *"
                    hint="預設 S4，可再自行調整。"
                    :options="soloOptions"
                    option-value="value"
                    option-label="label"
                    emit-value
                    map-options
                    :loading="solosLoading"
                    :disable="submitting || solos.length === 0"
                    :rules="[requiredSelectRule]"
                    lazy-rules
                  />

                  <div class="question-form-dialog__full">
                    <div
                      v-for="(extra, extraIndex) in item.accepted_answers"
                      :key="extraIndex"
                      class="row items-center q-gutter-sm q-mb-sm"
                    >
                      <q-input
                        v-model="item.accepted_answers[extraIndex]"
                        class="col"
                        outlined
                        :label="`也可以接受 ${extraIndex + 1}`"
                        hint="另一種修正寫法，對到任一個就算這行正確"
                        :disable="submitting"
                      />

                      <q-btn
                        flat
                        round
                        dense
                        icon="close"
                        color="grey-7"
                        :disable="submitting"
                        @click="removeAcceptedAnswer(item, extraIndex)"
                      />
                    </div>

                    <q-btn
                      flat
                      dense
                      no-caps
                      color="blue"
                      icon="add"
                      label="加上其他答案"
                      :disable="submitting"
                      @click="addAcceptedAnswer(item)"
                    />
                  </div>

                  <q-input
                    v-model="item.description"
                    outlined
                    type="textarea"
                    label="錯誤原因（選填）"
                    class="question-form-dialog__full"
                    :disable="submitting"
                  />
                </div>

                <q-btn
                  v-if="form.sub_answers.length > 1"
                  flat
                  round
                  dense
                  icon="delete"
                  color="negative"
                  :disable="submitting"
                  @click="removeSubAnswer(index)"
                >
                  <q-tooltip> 刪除錯誤行 </q-tooltip>
                </q-btn>
              </div>
            </div>
          </section>

          <!-- =========================
               Coding
          ========================== -->
          <section v-if="form.type === 'coding'" class="question-form-dialog__section">
            <div class="question-form-dialog__section-header">
              <div>
                <div class="question-form-dialog__section-title">程式實作設定</div>

                <div class="question-form-dialog__section-description">
                  設定學生可看到的初始程式碼、題目標註
                  SOLO，以及只提供教師查看的希望的答案與參考答案。
                </div>
              </div>
            </div>

            <q-banner rounded class="bg-blue-1 text-blue-9 q-mb-md">
              <template #avatar>
                <q-icon name="code" color="blue" />
              </template>

              初始程式碼會提供給學生；希望的答案與參考答案只供教師覆核使用。學生實際 SOLO
              仍由老師覆核或 AI 批改給定。
            </q-banner>

            <q-select
              v-model.number="form.solo"
              outlined
              class="q-mb-md"
              label="SOLO 編碼 *"
              hint="題目標註層級，預設 S4；統計與覆核門檻會用到。"
              :options="soloOptions"
              option-value="value"
              option-label="label"
              emit-value
              map-options
              :loading="solosLoading"
              :disable="submitting || solos.length === 0"
              :rules="[requiredSelectRule]"
              lazy-rules
            />

            <div class="question-form-dialog__coding-fields">
              <div class="question-form-dialog__coding-editor">
                <div class="text-subtitle2 q-mb-xs">初始程式碼 / 已知條件（選填）</div>

                <div class="text-caption text-grey-7 q-mb-sm">
                  學生作答時會看到這段內容，並可直接在此基礎上繼續完成程式。
                </div>

                <CodeEditor v-model="form.starter_code" theme="teacher" :disabled="submitting" />
              </div>

              <div class="question-form-dialog__coding-editor">
                <div class="text-subtitle2 q-mb-xs">希望的答案（選填）</div>

                <div class="text-caption text-grey-7 q-mb-sm">
                  只供教師覆核使用，不會回傳給學生。
                </div>

                <CodeEditor v-model="form.expected_output" theme="teacher" :disabled="submitting" />
              </div>

              <div class="question-form-dialog__coding-editor">
                <div class="text-subtitle2 q-mb-xs">參考答案（選填）</div>

                <div class="text-caption text-grey-7 q-mb-sm">
                  只供教師覆核使用，不會回傳給學生。
                </div>

                <CodeEditor
                  v-model="form.reference_answer"
                  theme="teacher"
                  :disabled="submitting"
                />
              </div>
            </div>
          </section>
          <!-- =========================
               Explanation
          ========================== -->
          <section class="question-form-dialog__section">
            <div class="question-form-dialog__section-header">
              <div>
                <div class="question-form-dialog__section-title">解題說明</div>

                <div class="question-form-dialog__section-description">
                  補充解題方向、答案解析或其他說明。
                </div>
              </div>
            </div>

            <q-input
              v-model="form.description"
              outlined
              type="textarea"
              autogrow
              label="解題說明（選填）"
              hint="可填寫解題方向、答案解析或補充說明"
              class="question-form-dialog__full"
              :disable="submitting"
            />
          </section>

          <!-- =========================
               Bloom
          ========================== -->
          <section class="question-form-dialog__section">
            <div class="question-form-dialog__section-header">
              <div>
                <div class="question-form-dialog__section-title">Bloom 認知分類</div>

                <div class="question-form-dialog__section-description">
                  指定此題希望評量的認知層級與知識向度。
                </div>
              </div>
            </div>

            <q-select
              v-model="form.bloom_id"
              outlined
              label="Bloom 編碼 *"
              :options="bloomSelectOptions"
              option-value="value"
              option-label="label"
              emit-value
              map-options
              behavior="menu"
              :loading="bloomsLoading"
              :disable="submitting"
              :rules="[requiredSelectRule]"
              lazy-rules
            >
              <template #option="scope">
                <q-item v-bind="scope.itemProps">
                  <q-item-section>
                    <q-item-label>
                      {{ scope.opt.label }}
                    </q-item-label>

                    <q-item-label v-if="scope.opt.caption" caption>
                      {{ scope.opt.caption }}
                    </q-item-label>
                  </q-item-section>
                </q-item>
              </template>
            </q-select>
          </section>

          <!-- =========================
               Knowledge Cards
          ========================== -->
          <section class="question-form-dialog__section">
            <div class="question-form-dialog__section-header">
              <div>
                <div class="question-form-dialog__section-title">關聯知識卡</div>

                <div class="question-form-dialog__section-description">
                  {{
                    isB11
                      ? 'B11 題目限定只能關聯一張知識卡。'
                      : '一道題目可以關聯一張或多張知識卡。'
                  }}
                  可先用章節／單元縮小範圍，再開下拉輸入關鍵字搜尋。
                </div>
              </div>
            </div>

            <q-banner
              v-if="isQuizBloom"
              rounded
              class="question-form-dialog__quiz-rule-banner q-mb-md"
            >
              <template #avatar>
                <q-icon name="bolt" color="amber-9" size="24px" />
              </template>

              <div class="question-form-dialog__quiz-rule-title">
                {{ quizRuleTitle }}
              </div>

              <div class="question-form-dialog__quiz-rule-description">
                <template v-if="isQuizEligibleType && form.knowledge_card_ids.length <= 1">
                  目前是 {{ form.bloom_id }} 的{{
                    form.type === 'choice' ? '選擇題' : '是非題'
                  }}；儲存後，這題會成為所選知識卡「小試身手」的候選題。
                </template>
                <template v-else-if="!isQuizEligibleType">
                  小試身手只收選擇題或是非題。這題仍可作為正式練習題。
                </template>
                <template v-else>
                  小試身手只收只掛一張知識卡的題目。這題掛了多張卡，會留在正式練習。
                </template>
              </div>

              <div v-if="b11SelectionAdjusted" class="question-form-dialog__quiz-rule-adjusted">
                你剛切換為 B11，系統已保留原本選取的第一張知識卡。
              </div>
            </q-banner>

            <div class="question-form-dialog__knowledge-filters">
              <q-select
                v-model="knowledgeCardChapterFilter"
                outlined
                dense
                clearable
                emit-value
                map-options
                label="篩選章節"
                :options="knowledgeCardChapterOptions"
                :loading="knowledgeCardsLoading"
                :disable="submitting || knowledgeCardsLoading"
                @update:model-value="handleKnowledgeCardChapterFilterChange"
              >
                <template #prepend>
                  <q-icon name="menu_book" size="18px" />
                </template>
              </q-select>

              <q-select
                v-model="knowledgeCardUnitFilter"
                outlined
                dense
                clearable
                emit-value
                map-options
                label="篩選單元"
                :options="knowledgeCardUnitOptions"
                :loading="knowledgeCardsLoading"
                :disable="submitting || knowledgeCardsLoading || !knowledgeCardChapterFilter"
                :hint="knowledgeCardChapterFilter ? undefined : '請先選擇章節'"
              >
                <template #prepend>
                  <q-icon name="view_list" size="18px" />
                </template>
              </q-select>
            </div>

            <q-select
              v-model="form.knowledge_card_ids"
              outlined
              multiple
              use-chips
              use-input
              use-filter
              input-debounce="0"
              emit-value
              map-options
              behavior="menu"
              label="關聯知識卡 *"
              hint="可輸入標題或章節／單元關鍵字搜尋"
              :options="knowledgeCardMenuOptions"
              option-value="id"
              option-label="label"
              :loading="knowledgeCardsLoading"
              :disable="submitting"
              :max-values="isB11 ? 1 : undefined"
              :rules="[requiredKnowledgeCardsRule]"
              lazy-rules
              @filter="filterKnowledgeCardOptions"
            >
              <template #option="scope">
                <q-item v-bind="scope.itemProps">
                  <q-item-section>
                    <q-item-label>
                      {{ scope.opt.title }}
                    </q-item-label>

                    <q-item-label v-if="scope.opt.path" caption>
                      {{ scope.opt.path }}
                    </q-item-label>
                  </q-item-section>

                  <q-item-section side>
                    <q-badge
                      v-if="scope.opt.example"
                      color="blue-1"
                      text-color="blue-8"
                      label="有程式範例"
                    />
                  </q-item-section>
                </q-item>
              </template>

              <template #selected-item="scope">
                <q-chip
                  removable
                  dense
                  color="blue-1"
                  text-color="blue-9"
                  @remove="scope.removeAtIndex(scope.index)"
                >
                  {{ scope.opt.title }}
                </q-chip>
              </template>
            </q-select>

            <!-- =========================
                 show_example
            ========================== -->
            <div class="question-form-dialog__example-setting">
              <div class="question-form-dialog__example-setting-content">
                <div class="question-form-dialog__example-setting-title">顯示知識卡程式範例</div>

                <div class="question-form-dialog__example-setting-description">
                  開啟後，學生作答此題時可以查看關聯知識卡的程式範例。
                </div>

                <div
                  v-if="form.knowledge_card_ids.length > 0"
                  class="question-form-dialog__example-setting-hint"
                >
                  目前選擇
                  {{ form.knowledge_card_ids.length }}
                  張知識卡，其中
                  {{ selectedExampleCount }}
                  張有程式範例。
                </div>
              </div>

              <q-toggle v-model="form.show_example" color="blue" keep-color :disable="submitting" />
            </div>
          </section>
        </q-form>
      </q-card-section>

      <q-separator />

      <!-- =========================
           Footer
      ========================== -->
      <q-card-actions class="question-form-dialog__actions">
        <q-btn flat label="取消" :disable="submitting" @click="closeDialog" />

        <q-btn
          unelevated
          color="blue"
          icon="save"
          :label="submitButtonLabel"
          :loading="submitting"
          @click="submitForm"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue';

import type { QForm } from 'quasar';

import CodeEditor from '../../common/CodeEditor.vue';

import type {
  TeacherBloom,
  TeacherQuestion,
  TeacherQuestionKnowledgeCardOption,
  TeacherSolo,
  TeacherQuestionOptionInput,
  TeacherQuestionRequest,
  TeacherQuestionSubAnswerInput,
  TeacherQuestionType,
} from '../../../types/teacher-question.js';

/*
 * ============================================================
 * Component Types
 * ============================================================
 */

type QuestionFormMode = 'create' | 'edit';

/*
 * API：
 *
 * TeacherQuestionOptionInput.description
 * → string | null | undefined
 *
 * 但 q-input 的 Form State
 * 統一使用 string。
 */
type QuestionOptionForm = Omit<TeacherQuestionOptionInput, 'description' | 'solo'> & {
  description: string;
  solo: number;
};

/*
 * 同樣把 description
 * 在表單內固定成 string。
 */
type QuestionSubAnswerForm = Omit<
  TeacherQuestionSubAnswerInput,
  'description' | 'sub_id' | 'solo' | 'accepted_answers'
> & {
  sub_id: number | null;

  description: string;
  solo: number;
  accepted_answers: string[];
};

/*
 * 大部分欄位直接沿用 TeacherQuestionRequest。
 *
 * 只有 UI Form 和 API Request
 * 型態不同的欄位才覆蓋。
 */
type QuestionFormState = Omit<
  TeacherQuestionRequest,
  | 'bloom_id'
  | 'description'
  | 'options'
  | 'sub_answers'
  | 'starter_code'
  | 'expected_output'
  | 'reference_answer'
  | 'solo'
> & {
  bloom_id: string | null;

  description: string;

  options: QuestionOptionForm[];

  sub_answers: QuestionSubAnswerForm[];

  starter_code: string;

  expected_output: string;

  reference_answer: string;

  solo: number;

  interpret_prompt: string;

  interpret_code: string;

  interpret_answer: string;

  interpret_answer_description: string;

  interpret_solo: number;
};

/*
 * QSelect 顯示用。
 */
interface BloomSelectOption {
  value: string;

  label: string;

  caption: string | null;
}

type KnowledgeCardSelectOption = TeacherQuestionKnowledgeCardOption & {
  label: string;

  path: string;
};

/*
 * ============================================================
 * Props
 * ============================================================
 */

const props = withDefaults(
  defineProps<{
    modelValue: boolean;

    mode?: QuestionFormMode;

    question?: TeacherQuestion | null;

    blooms: TeacherBloom[];

    knowledgeCards: TeacherQuestionKnowledgeCardOption[];

    solos: TeacherSolo[];

    submitting?: boolean;

    bloomsLoading?: boolean;

    knowledgeCardsLoading?: boolean;

    solosLoading?: boolean;

    errorMessage?: string;
  }>(),
  {
    mode: 'create',

    question: null,

    submitting: false,

    bloomsLoading: false,

    knowledgeCardsLoading: false,

    solosLoading: false,

    errorMessage: '',
  },
);

/*
 * ============================================================
 * Emits
 * ============================================================
 */

const emit = defineEmits<{
  'update:modelValue': [value: boolean];

  submit: [data: TeacherQuestionRequest];

  close: [];
}>();

/*
 * ============================================================
 * Ref
 * ============================================================
 */

const formRef = ref<QForm | null>(null);

const localError = ref('');

const b11SelectionAdjusted = ref(false);

const knowledgeCardChapterFilter = ref<string | null>(null);

const knowledgeCardUnitFilter = ref<string | null>(null);

const knowledgeCardMenuOptions = ref<KnowledgeCardSelectOption[]>([]);

/*
 * ============================================================
 * Static Options
 * ============================================================
 */

const questionTypeOptions: {
  label: string;

  value: TeacherQuestionType;
}[] = [
  {
    label: '選擇題',
    value: 'choice',
  },
  {
    label: '是非題',
    value: 'true_false',
  },
  {
    label: '填空題',
    value: 'fill',
  },
  {
    label: '除錯題',
    value: 'debug',
  },
  {
    label: '程式解讀題',
    value: 'interpret',
  },
  {
    label: '程式實作題',
    value: 'coding',
  },
];

/*
 * ============================================================
 * Bloom × SOLO 評量表
 * ============================================================
 *
 * 答錯為 S1；答對時 B11 為 S2、其他 Bloom 為 S3（與 Backend 預設一致）。
 */
const WRONG_SOLO = 1;

/** 解讀／除錯／實作全對預設 S4 */
const RELATIONAL_SOLO = 4;

function defaultCorrectSolo(bloomId: string | null): number {
  return (bloomId ?? '').toUpperCase() === 'B11' ? 2 : 3;
}

function defaultSubAnswerSolo(type: TeacherQuestionType, bloomId: string | null): number {
  return type === 'fill' ? defaultCorrectSolo(bloomId) : RELATIONAL_SOLO;
}

/*
 * ============================================================
 * Default Form
 * ============================================================
 */

function createChoiceOptions(): QuestionOptionForm[] {
  return [
    {
      title: '',
      description: '',
      is_answer: false,
      solo: WRONG_SOLO,
    },
    {
      title: '',
      description: '',
      is_answer: false,
      solo: WRONG_SOLO,
    },
    {
      title: '',
      description: '',
      is_answer: false,
      solo: WRONG_SOLO,
    },
    {
      title: '',
      description: '',
      is_answer: false,
      solo: WRONG_SOLO,
    },
  ];
}

function createTrueFalseOptions(): QuestionOptionForm[] {
  return [
    {
      title: '正確',
      description: '',
      is_answer: false,
      solo: WRONG_SOLO,
    },
    {
      title: '錯誤',
      description: '',
      is_answer: false,
      solo: WRONG_SOLO,
    },
  ];
}

function createSubAnswers(
  type: TeacherQuestionType,
  bloomId: string | null,
): QuestionSubAnswerForm[] {
  return [
    {
      /*
       * Fill / Interpret：
       * sub_id 由答案順序決定。
       *
       * Debug：
       * sub_id 必須由老師輸入實際錯誤行號。
       */
      sub_id: type === 'debug' ? null : 1,

      answer: '',

      accepted_answers: [],

      description: '',
      solo: defaultSubAnswerSolo(type, bloomId),
    },
  ];
}

function createEmptyForm(): QuestionFormState {
  return {
    title: '',

    type: 'choice',

    question_content: '',

    bloom_id: null,

    description: '',

    /*
     * 新增題目預設：
     * 不允許學生查看知識卡 example。
     */
    show_example: true,

    knowledge_card_ids: [],

    options: createChoiceOptions(),

    sub_answers: [],

    starter_code: '',

    expected_output: '',

    reference_answer: '',

    solo: RELATIONAL_SOLO,

    interpret_prompt: '',

    interpret_code: '',

    interpret_answer: '',

    interpret_answer_description: '',

    interpret_solo: RELATIONAL_SOLO,
  };
}

const form = reactive<QuestionFormState>(createEmptyForm());

const soloOptions = computed(() =>
  props.solos.map((solo) => ({
    value: solo.level,
    label: `${solo.code}${solo.title ? `・${solo.title}` : ''}`,
    description: solo.description,
  })),
);

/*
 * ============================================================
 * Computed
 * ============================================================
 */

const dialogTitle = computed(() => {
  return props.mode === 'edit' ? '修改題目' : '新增題目';
});

const submitButtonLabel = computed(() => {
  return props.mode === 'edit' ? '儲存修改' : '建立題目';
});

const displayError = computed(() => {
  return props.errorMessage || localError.value;
});

const isOptionType = computed(() => {
  return form.type === 'choice' || form.type === 'true_false';
});

const isB11 = computed(() => {
  return (form.bloom_id ?? '').toUpperCase() === 'B11';
});

const isQuizBloom = computed(() => {
  return ['B11', 'B12', 'B13'].includes((form.bloom_id ?? '').toUpperCase());
});

const quizRuleTitle = computed(() => {
  const bloomId = (form.bloom_id ?? '').toUpperCase();
  return `${bloomId} 限定單一知識卡`;
});

const isQuizEligibleType = computed(() => {
  return form.type === 'choice' || form.type === 'true_false';
});

const optionSectionTitle = computed(() => {
  return form.type === 'true_false' ? '是非題答案' : '選擇題選項';
});

/*
 * Bloom QSelect
 */
const bloomSelectOptions = computed<BloomSelectOption[]>(() => {
  return props.blooms.map((bloom) => ({
    value: bloom.id,

    label: `${bloom.id}｜${bloom.title}`,

    caption: bloom.cognition_info,
  }));
});

/*
 * Knowledge Card QSelect
 */
const allKnowledgeCardSelectOptions = computed<KnowledgeCardSelectOption[]>(() => {
  return props.knowledgeCards.map((card) => {
    const path = [card.chapter_name, card.unit_name].filter(Boolean).join(' / ');

    return {
      ...card,

      label: card.title,

      path,
    };
  });
});

const knowledgeCardChapterOptions = computed(() => {
  const names = [
    ...new Set(
      props.knowledgeCards
        .map((card) => card.chapter_name?.trim() || null)
        .filter((name): name is string => Boolean(name)),
    ),
  ].sort((a, b) => a.localeCompare(b, 'zh-Hant'));

  return names.map((name) => ({
    label: name,
    value: name,
  }));
});

const knowledgeCardUnitOptions = computed(() => {
  const cards = knowledgeCardChapterFilter.value
    ? props.knowledgeCards.filter((card) => card.chapter_name === knowledgeCardChapterFilter.value)
    : [];

  const names = [
    ...new Set(
      cards
        .map((card) => card.unit_name?.trim() || null)
        .filter((name): name is string => Boolean(name)),
    ),
  ].sort((a, b) => a.localeCompare(b, 'zh-Hant'));

  return names.map((name) => ({
    label: name,
    value: name,
  }));
});

/*
 * 章節／單元篩選後的知識卡；已選項目即使不在篩選範圍內仍保留，避免 chip 消失。
 */
const knowledgeCardSelectOptions = computed<KnowledgeCardSelectOption[]>(() => {
  let list = allKnowledgeCardSelectOptions.value;

  if (knowledgeCardChapterFilter.value) {
    list = list.filter((card) => card.chapter_name === knowledgeCardChapterFilter.value);
  }

  if (knowledgeCardUnitFilter.value) {
    list = list.filter((card) => card.unit_name === knowledgeCardUnitFilter.value);
  }

  const selectedIds = new Set(form.knowledge_card_ids);
  const visibleIds = new Set(list.map((card) => card.id));

  for (const card of allKnowledgeCardSelectOptions.value) {
    if (selectedIds.has(card.id) && !visibleIds.has(card.id)) {
      list = [...list, card];
      visibleIds.add(card.id);
    }
  }

  return list;
});

watch(
  knowledgeCardSelectOptions,
  (options) => {
    knowledgeCardMenuOptions.value = options;
  },
  { immediate: true },
);

function handleKnowledgeCardChapterFilterChange() {
  knowledgeCardUnitFilter.value = null;
}

function filterKnowledgeCardOptions(value: string, update: (callback: () => void) => void) {
  update(() => {
    const needle = value.trim().toLowerCase();
    const base = knowledgeCardSelectOptions.value;

    knowledgeCardMenuOptions.value = needle
      ? base.filter(
          (card) =>
            card.title.toLowerCase().includes(needle) || card.path.toLowerCase().includes(needle),
        )
      : base;
  });
}

function resetKnowledgeCardFilters() {
  knowledgeCardChapterFilter.value = null;
  knowledgeCardUnitFilter.value = null;
  knowledgeCardMenuOptions.value = knowledgeCardSelectOptions.value;
}

/*
 * 目前被選中的 Knowledge Cards。
 */
const selectedKnowledgeCards = computed(() => {
  const ids = new Set(form.knowledge_card_ids);

  return props.knowledgeCards.filter((card) => ids.has(card.id));
});

/*
 * 被選中的知識卡裡，
 * 有 example 的數量。
 */
const selectedExampleCount = computed(() => {
  return selectedKnowledgeCards.value.filter((card) => Boolean(card.example?.trim())).length;
});

/*
 * Choice / True False
 * 單選正確答案。
 */
const correctOptionIndex = computed<number | null>({
  get() {
    const index = form.options.findIndex((option) => option.is_answer);

    return index >= 0 ? index : null;
  },

  set(selectedIndex) {
    form.options.forEach((option, index) => {
      const isAnswer = index === selectedIndex;

      // 換正解時，新正解帶入 Bloom 預設 SOLO，原正解改回 S1。
      if (option.is_answer !== isAnswer) {
        option.solo = isAnswer ? defaultCorrectSolo(form.bloom_id) : WRONG_SOLO;
      }

      option.is_answer = isAnswer;
    });
  },
});

/*
 * ============================================================
 * Validation Rules
 * ============================================================
 */

function requiredTextRule(value: string | null | undefined) {
  return Boolean(value?.trim()) || '此欄位為必填';
}

function requiredSelectRule(value: string | null) {
  return Boolean(value) || '請選擇 Bloom 編碼';
}

function requiredKnowledgeCardsRule(value: number[]) {
  if (isB11.value) {
    return value.length === 1 || 'B11 題目必須且只能選擇一張知識卡';
  }

  return value.length > 0 || '請至少選擇一張知識卡';
}

/*
 * ============================================================
 * Form Initialize
 * ============================================================
 */

/*
 * 載入或重設表單時 Bloom 也會跟著變，這時不能依 Bloom 覆寫既有的 SOLO。
 * 須在表單資料都改完後呼叫，nextTick 才會排在 Bloom watcher 之後。
 */
let syncingForm = false;

function pauseBloomSoloSync() {
  syncingForm = true;

  void nextTick(() => {
    syncingForm = false;
  });
}

function resetForm() {
  Object.assign(form, createEmptyForm());

  localError.value = '';

  b11SelectionAdjusted.value = false;

  resetKnowledgeCardFilters();

  formRef.value?.resetValidation();

  pauseBloomSoloSync();
}

const INTERPRET_CODE_MARKER = '<!--code-stem-->';

function splitInterpretContent(content: string) {
  const markerIndex = content.indexOf(INTERPRET_CODE_MARKER);

  if (markerIndex < 0) {
    return {
      prompt: '',
      code: content,
    };
  }

  return {
    prompt: content.slice(0, markerIndex).trim(),
    code: content.slice(markerIndex + INTERPRET_CODE_MARKER.length).trim(),
  };
}

function buildInterpretContent() {
  return `${form.interpret_prompt.trim()}\n${INTERPRET_CODE_MARKER}\n${form.interpret_code}`;
}

/*
 * Backend Question
 * ↓
 * Dialog Form
 */
function fillForm(question: TeacherQuestion) {
  form.title = question.title;

  form.type = question.type;

  form.question_content = question.question_content;

  if (question.type === 'interpret') {
    const interpretContent = splitInterpretContent(question.question_content);

    form.interpret_prompt = interpretContent.prompt;

    form.interpret_code = interpretContent.code;
  } else {
    form.interpret_prompt = '';

    form.interpret_code = '';
  }

  form.bloom_id = question.bloom_id;

  form.description = question.description ?? '';

  form.starter_code = question.starter_code ?? '';

  form.expected_output = question.expected_output ?? '';

  form.reference_answer = question.reference_answer ?? '';

  /*
   * 新欄位：
   *
   * 舊資料若沒有值，
   * 一律視為 false。
   */
  form.show_example = question.show_example ?? true;

  /*
   * 優先使用 knowledge_card_ids。
   *
   * 若 Backend Response
   * 沒有帶 ids，
   * 則由 knowledge_cards 取得。
   */
  form.knowledge_card_ids = question.knowledge_card_ids?.length
    ? [...question.knowledge_card_ids]
    : question.knowledge_cards.map((card) => card.id);

  /*
   * Backend：
   *
   * TeacherQuestionOption
   *
   * ↓
   *
   * Form：
   *
   * QuestionOptionForm
   */
  form.options = question.options.map((option) => ({
    title: option.title,

    description: option.description ?? '',

    is_answer: option.is_answer,

    solo: option.solo ?? (option.is_answer ? defaultCorrectSolo(question.bloom_id) : WRONG_SOLO),
  }));

  /*
   * Backend：
   *
   * TeacherQuestionSubAnswer
   *
   * ↓
   *
   * Form：
   *
   * QuestionSubAnswerForm
   */
  form.sub_answers = question.sub_answers.map((item) => ({
    sub_id: item.sub_id,

    answer: item.answer,

    accepted_answers: [...(item.accepted_answers ?? [])],

    description: item.description ?? '',

    solo: item.solo ?? defaultSubAnswerSolo(question.type, question.bloom_id),
  }));

  form.solo = question.solo ?? RELATIONAL_SOLO;

  if (form.type === 'interpret') {
    const firstAnswer = form.sub_answers[0];

    form.interpret_answer = firstAnswer?.answer ?? '';

    form.interpret_answer_description = firstAnswer?.description ?? '';

    form.interpret_solo = firstAnswer?.solo ?? RELATIONAL_SOLO;

    form.sub_answers = createSubAnswers('interpret', question.bloom_id);
  } else {
    form.interpret_answer = '';

    form.interpret_answer_description = '';

    form.interpret_solo = RELATIONAL_SOLO;
  }

  /*
   * 相容舊題資料：
   * 如果該題型理論上需要選項，
   * 但 Backend 沒有回選項，
   * 就建立預設值。
   */
  if (form.type === 'choice' && form.options.length === 0) {
    form.options = createChoiceOptions();
  }

  if (form.type === 'true_false' && form.options.length === 0) {
    form.options = createTrueFalseOptions();
  }

  if (['fill', 'debug', 'interpret'].includes(form.type) && form.sub_answers.length === 0) {
    form.sub_answers = createSubAnswers(form.type, question.bloom_id);
  }

  localError.value = '';

  formRef.value?.resetValidation();

  pauseBloomSoloSync();
}

function initializeForm() {
  if (props.mode === 'edit' && props.question) {
    fillForm(props.question);

    return;
  }

  resetForm();
}

/*
 * B11 題目依目前產品規則只能關聯一張知識卡。
 * 從其他 Bloom 切換到 B11 時，若原本選了多張卡，
 * 保留第一張，避免送出不符合規則的 payload。
 */
watch(
  () => form.bloom_id,
  (bloomId) => {
    const becameB11 = (bloomId ?? '').toUpperCase() === 'B11';

    if (!becameB11) {
      b11SelectionAdjusted.value = false;
      return;
    }

    if (form.knowledge_card_ids.length > 1) {
      form.knowledge_card_ids = form.knowledge_card_ids.slice(0, 1);
      b11SelectionAdjusted.value = true;
    }
  },
);

/*
 * 老師改 Bloom 時，正解選項與填空格的 SOLO 跟著換成新的 Bloom 預設；
 * 已手動改成其他層級的不覆寫。
 */
watch(
  () => form.bloom_id,
  (bloomId, previousBloomId) => {
    if (syncingForm) {
      return;
    }

    const previousSolo = defaultCorrectSolo(previousBloomId);
    const nextSolo = defaultCorrectSolo(bloomId);

    if (previousSolo === nextSolo) {
      return;
    }

    form.options.forEach((option) => {
      if (option.is_answer && option.solo === previousSolo) {
        option.solo = nextSolo;
      }
    });

    if (form.type === 'fill') {
      form.sub_answers.forEach((item) => {
        if (item.solo === previousSolo) {
          item.solo = nextSolo;
        }
      });
    }
  },
);

watch(
  () => form.knowledge_card_ids,
  (ids) => {
    if (isB11.value && ids.length <= 1 && b11SelectionAdjusted.value) {
      // 保留提示直到老師主動更動一次選擇，之後就不再干擾。
      b11SelectionAdjusted.value = false;
    }
  },
  { deep: true },
);

/*
 * ============================================================
 * Question Type
 * ============================================================
 */

function handleTypeChange(type: TeacherQuestionType) {
  localError.value = '';

  switch (type) {
    case 'choice':
      form.options = createChoiceOptions();

      form.sub_answers = [];

      break;

    case 'true_false':
      form.options = createTrueFalseOptions();

      form.sub_answers = [];

      break;

    case 'fill':
    case 'debug':
      form.options = [];

      form.sub_answers = createSubAnswers(type, form.bloom_id);

      break;

    case 'interpret':
      form.options = [];

      form.sub_answers = createSubAnswers('interpret', form.bloom_id);

      form.question_content = '';

      form.interpret_prompt = '';

      form.interpret_code = '';

      form.interpret_answer = '';

      form.interpret_answer_description = '';

      form.interpret_solo = RELATIONAL_SOLO;

      break;

    case 'coding':
      form.options = [];

      form.sub_answers = [];

      form.solo = RELATIONAL_SOLO;

      break;
  }
}

/*
 * ============================================================
 * Choice Options
 * ============================================================
 */

function addOption() {
  form.options.push({
    title: '',

    description: '',

    is_answer: false,
    solo: WRONG_SOLO,
  });
}

function removeOption(index: number) {
  if (form.options.length <= 2) {
    return;
  }

  form.options.splice(index, 1);
}

/*
 * ============================================================
 * Sub Answers
 * ============================================================
 */

function addSubAnswer() {
  form.sub_answers.push({
    /*
     * Debug 必須讓老師自行指定錯誤行號。
     */
    sub_id: form.type === 'debug' ? null : form.sub_answers.length + 1,

    answer: '',

    accepted_answers: [],

    description: '',
    solo: defaultSubAnswerSolo(form.type, form.bloom_id),
  });
}

function addAcceptedAnswer(item: QuestionSubAnswerForm) {
  item.accepted_answers.push('');
}

function removeAcceptedAnswer(item: QuestionSubAnswerForm, index: number) {
  item.accepted_answers.splice(index, 1);
}

function acceptedAnswerPayload(answers: string[]) {
  return answers.map((answer) => answer.trim()).filter((answer) => answer !== '');
}

function removeSubAnswer(index: number) {
  if (form.sub_answers.length <= 1) {
    return;
  }

  form.sub_answers.splice(index, 1);

  /*
   * Fill / Interpret：
   * sub_id 是答案順序，所以重新編號。
   *
   * Debug：
   * sub_id 是真實行號，不能重新編號。
   */
  if (form.type !== 'debug') {
    form.sub_answers.forEach((item, itemIndex) => {
      item.sub_id = itemIndex + 1;
    });
  }
}

/*
 * ============================================================
 * Type-specific Validation
 * ============================================================
 */

function validateTypeSpecific(): string | null {
  /*
   * Debug 的題目內容改用 CodeMirror，
   * 不會經過 q-input rules，因此在這裡補必填驗證。
   */
  if (form.type === 'debug' && !form.question_content.trim()) {
    return '請輸入待除錯程式碼';
  }

  if (form.type === 'interpret') {
    if (!form.interpret_prompt.trim()) {
      return '請輸入程式解讀題的提問方式';
    }

    if (!form.interpret_code.trim()) {
      return '請輸入待解讀程式碼';
    }
  }

  if (isB11.value && form.knowledge_card_ids.length !== 1) {
    return 'B11 題目必須且只能選擇一張知識卡';
  }

  /*
   * Choice / True False
   */
  if (isOptionType.value) {
    if (form.options.length < 2) {
      return '選擇題至少需要兩個選項';
    }

    const hasEmptyOption = form.options.some((option) => !option.title.trim());

    if (hasEmptyOption) {
      return '請填寫完整的選項內容';
    }

    const answerCount = form.options.filter((option) => option.is_answer).length;

    if (answerCount !== 1) {
      return '請選擇一個正確答案';
    }
  }

  /*
   * Interpret 固定單一答案。
   */
  if (form.type === 'interpret' && !form.interpret_answer.trim()) {
    return '請填寫程式解讀題的標準答案';
  }

  /*
   * Fill / Debug
   */
  if (form.type === 'fill' || form.type === 'debug') {
    if (form.sub_answers.length === 0) {
      return '請至少設定一個標準答案';
    }

    const hasEmptyAnswer = form.sub_answers.some((item) => !item.answer.trim());

    if (hasEmptyAnswer) {
      return form.type === 'debug' ? '請填寫完整的修正後程式碼' : '請填寫完整的標準答案';
    }

    if (form.type === 'debug') {
      const lineNumbers = form.sub_answers.map((item) => item.sub_id);

      const hasInvalidLineNumber = lineNumbers.some(
        (lineNumber) => lineNumber === null || !Number.isInteger(lineNumber) || lineNumber <= 0,
      );

      if (hasInvalidLineNumber) {
        return '請填寫正確的錯誤行號';
      }

      const totalLines = form.question_content.split(/\r?\n/).length;

      const hasOutOfRangeLineNumber = lineNumbers.some(
        (lineNumber) => lineNumber !== null && lineNumber > totalLines,
      );

      if (hasOutOfRangeLineNumber) {
        return `錯誤行號不可超過程式碼總行數（${totalLines} 行）`;
      }

      const uniqueLineNumbers = new Set(lineNumbers);

      if (uniqueLineNumbers.size !== lineNumbers.length) {
        return '同一個錯誤行號不可重複設定';
      }
    }
  }

  return null;
}

/*
 * ============================================================
 * Build API Request
 * ============================================================
 */

function buildRequest(): TeacherQuestionRequest {
  const payload: TeacherQuestionRequest = {
    title: form.title.trim(),

    type: form.type,

    /*
     * Debug 的 sub_id 是實際程式行號。
     * 不可 trim 掉前後空白行，否則儲存後行號可能位移。
     */
    question_content:
      form.type === 'debug' || form.type === 'fill'
        ? form.question_content
        : form.type === 'interpret'
          ? buildInterpretContent()
          : form.question_content.trim(),

    bloom_id: form.bloom_id ?? '',

    description: form.description.trim() || null,

    /*
     * 新欄位：
     *
     * 明確送 true / false，
     * 不依賴 Backend Default。
     */
    show_example: form.show_example,

    knowledge_card_ids: [...form.knowledge_card_ids],
  };

  /*
   * Choice / True False
   */
  if (form.type === 'choice' || form.type === 'true_false') {
    // 每個選項只送一個 solo，學生作答後沿用該值，不拆成正誤兩組編碼。
    payload.options = form.options.map((option) => ({
      title: option.title.trim(),

      description: option.description.trim() || null,

      is_answer: option.is_answer,

      solo: option.solo ?? (option.is_answer ? defaultCorrectSolo(form.bloom_id) : WRONG_SOLO),
    }));
  }

  /*
   * Fill
   */
  if (form.type === 'fill') {
    // 每個填空格只送一個 solo：該格答對時記錄這個值，答錯一律為 S1（Backend 判定）。
    payload.sub_answers = form.sub_answers.map((item, index) => ({
      sub_id: index + 1,

      answer: item.answer.trim(),

      accepted_answers: acceptedAnswerPayload(item.accepted_answers),

      description: item.description.trim() || null,

      solo: item.solo ?? defaultCorrectSolo(form.bloom_id),
    }));
  }

  /*
   * Interpret
   *
   * 程式解讀題固定只有一個標準答案。
   */
  if (form.type === 'interpret') {
    payload.sub_answers = [
      {
        sub_id: 1,

        answer: form.interpret_answer.trim(),

        description: form.interpret_answer_description.trim() || null,

        solo: form.interpret_solo ?? RELATIONAL_SOLO,
      },
    ];
  }

  /*
   * Debug
   */
  if (form.type === 'debug') {
    payload.sub_answers = form.sub_answers.map((item) => ({
      /*
       * 使用老師真正輸入的錯誤行號。
       */
      sub_id: item.sub_id as number,

      answer: item.answer.trim(),

      accepted_answers: acceptedAnswerPayload(item.accepted_answers),

      description: item.description.trim() || null,

      solo: item.solo ?? RELATIONAL_SOLO,
    }));
  }

  if (form.type === 'coding') {
    payload.starter_code = nullableText(form.starter_code);

    payload.expected_output = nullableText(form.expected_output);

    payload.reference_answer = nullableText(form.reference_answer);

    payload.solo = form.solo ?? RELATIONAL_SOLO;
  }

  return payload;
}

/*
 * ============================================================
 * Submit
 * ============================================================
 */

async function submitForm() {
  if (props.submitting) {
    return;
  }

  localError.value = '';

  const valid = await formRef.value?.validate();

  if (valid === false) {
    localError.value = '請先確認所有必填欄位';

    return;
  }

  const typeError = validateTypeSpecific();

  if (typeError) {
    localError.value = typeError;

    return;
  }

  const payload = buildRequest();

  emit('submit', payload);
}

/*
 * ============================================================
 * Dialog
 * ============================================================
 */

function closeDialog() {
  if (props.submitting) {
    return;
  }

  emit('update:modelValue', false);

  emit('close');
}

function handleDialogModelUpdate(value: boolean) {
  if (props.submitting && !value) {
    return;
  }

  emit('update:modelValue', value);

  if (!value) {
    emit('close');
  }
}

/*
 * ============================================================
 * Watch
 * ============================================================
 */

/*
 * Dialog 每次打開：
 *
 * Create → Reset
 * Edit   → 填入 question
 */
watch(
  () => props.modelValue,

  (open) => {
    if (open) {
      initializeForm();
    }
  },
);

/*
 * 編輯狀態下，
 * 如果 Parent 更新 question，
 * 同步重新填入。
 */
watch(
  () => props.question,

  (question) => {
    if (!props.modelValue || props.mode !== 'edit' || !question) {
      return;
    }

    fillForm(question);
  },
);

function positiveIntegerRule(value: number | string | null | undefined) {
  const numberValue = Number(value);

  return (Number.isInteger(numberValue) && numberValue > 0) || '請輸入大於 0 的整數行號';
}

function nullableText(value: string): string | null {
  return value.trim() ? value : null;
}
</script>
