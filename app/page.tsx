"use client";

import { useState, useRef } from "react";

interface DayMenu {
  朝?: string;
  昼?: string;
  夜?: string;
}

interface MenuData {
  [key: string]: DayMenu;
}

interface ShoppingListData {
  野菜: string[];
  "肉・魚": string[];
  その他: string[];
}

interface GenerateResult {
  menu: MenuData;
  shoppingList: ShoppingListData;
}

interface DayData {
  meals: string[];
  request: string;
  ingredients: string;
  presets: string[];
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<"menu" | "shopping">("menu");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<GenerateResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const days = [
    "月曜日",
    "火曜日",
    "水曜日",
    "木曜日",
    "金曜日",
    "土曜日",
    "日曜日",
  ];

  // 各曜日のmealチェックボックスとプリセットの状態管理
  const [dayStates, setDayStates] = useState<{
    [key: string]: DayData;
  }>(() => {
    const initial: { [key: string]: DayData } = {};
    days.forEach((day) => {
      initial[day] = {
        meals: ["morning", "lunch", "dinner"],
        request: "",
        ingredients: "",
        presets: [],
      };
    });
    return initial;
  });

  // 基本設定のref
  const familySizeRef = useRef<HTMLInputElement>(null);
  const allergiesRef = useRef<HTMLInputElement>(null);

  // 各曜日の入力フィールドのref
  const requestRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});
  const ingredientsRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

  const handleMealToggle = (day: string, meal: string) => {
    setDayStates((prev) => {
      const currentMeals = prev[day].meals;
      const newMeals = currentMeals.includes(meal)
        ? currentMeals.filter((m) => m !== meal)
        : [...currentMeals, meal];
      return {
        ...prev,
        [day]: {
          ...prev[day],
          meals: newMeals,
        },
      };
    });
  };

  const handlePresetToggle = (day: string, preset: string) => {
    setDayStates((prev) => {
      const currentPresets = prev[day].presets;
      const newPresets = currentPresets.includes(preset)
        ? currentPresets.filter((p) => p !== preset)
        : [...currentPresets, preset];
      return {
        ...prev,
        [day]: {
          ...prev[day],
          presets: newPresets,
        },
      };
    });
  };

  const handleGenerate = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // フォームデータの収集
      const familySize = familySizeRef.current?.value
        ? parseInt(familySizeRef.current.value, 10)
        : undefined;
      const allergies = allergiesRef.current?.value || "";

      const daysData: { [key: string]: DayData } = {};
      days.forEach((day) => {
        daysData[day] = {
          meals: dayStates[day].meals,
          request: requestRefs.current[day]?.value || "",
          ingredients: ingredientsRefs.current[day]?.value || "",
          presets: dayStates[day].presets,
        };
      });

      // API呼び出し
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          familySize,
          allergies,
          days: daysData,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "献立の生成に失敗しました");
      }

      const data: GenerateResult = await response.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "献立の生成に失敗しました");
      console.error("Error generating menu:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerateDay = async (day: string) => {
    // 将来的に個別の再生成機能を実装する場合のプレースホルダー
    // 現在は全体の再生成を実行
    await handleGenerate();
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 via-white to-orange-50/60 px-4 py-10 font-sans text-zinc-900 sm:px-6 sm:py-12">
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-10 rounded-3xl bg-white/90 p-6 shadow-lg ring-1 ring-orange-100 backdrop-blur-sm sm:gap-12 sm:p-10">
        {/* ヘッダー */}
        <header className="space-y-3">
          <p className="inline-flex items-center rounded-full bg-orange-50 px-3 py-1 text-xs font-medium text-orange-600 ring-1 ring-orange-100">
            毎日の献立づくりを、AIでかんたんに。
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">
            AI献立プランナー
          </h1>
          <p className="text-sm leading-relaxed text-zinc-600 sm:text-base">
            1週間分の要望を入力すると、AIが朝・昼・晩の献立案をまとめて提案します。
            各曜日で献立を作る時間帯を選択し、「肉」「魚」「時短」などのプリセットボタンで条件を指定できます。
          </p>
        </header>

        {/* 共通設定エリア */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-500">
            基本設定
          </h2>
          <div className="grid gap-4 rounded-2xl bg-orange-50/60 p-5 ring-1 ring-orange-100 sm:grid-cols-2 sm:gap-6 sm:p-6">
            {/* 家族の人数 */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-zinc-700">
                家族の人数
              </label>
              <input
                ref={familySizeRef}
                type="number"
                min="1"
                max="20"
                placeholder="例：4"
                className="w-full rounded-lg border border-orange-100 bg-white/90 px-4 py-2.5 text-sm shadow-inner outline-none ring-0 placeholder:text-zinc-400 focus:border-orange-300 focus:ring-2 focus:ring-orange-200"
              />
            </div>

            {/* 苦手な食材・アレルギー */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-zinc-700">
                苦手な食材・アレルギー
              </label>
              <input
                ref={allergiesRef}
                type="text"
                placeholder="例：エビ、カニ、ピーマン など"
                className="w-full rounded-lg border border-orange-100 bg-white/90 px-4 py-2.5 text-sm shadow-inner outline-none ring-0 placeholder:text-zinc-400 focus:border-orange-300 focus:ring-2 focus:ring-orange-200"
              />
            </div>
          </div>
        </section>

        {/* 入力エリア */}
        <section className="space-y-5">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-500">
            曜日ごとの要望を入力
          </h2>

          <div className="grid gap-5 rounded-2xl bg-orange-50/60 p-5 ring-1 ring-orange-100 sm:gap-6 sm:p-6">
            {days.map((day) => (
              <div
                key={day}
                className="flex flex-col gap-4 rounded-xl bg-white/80 p-5 shadow-sm ring-1 ring-orange-100 sm:gap-5 sm:p-6"
              >
                {/* 曜日名 */}
                <div className="flex items-center justify-between">
                  <span className="text-base font-semibold text-zinc-800 sm:text-lg">
                    {day}
                  </span>
                </div>

                {/* 朝・昼・夜の選択 */}
                <div className="flex flex-col gap-2.5">
                  <label className="text-xs font-medium text-zinc-600">
                    献立を作る時間帯
                  </label>
                  <div className="flex flex-wrap gap-3">
                    {[
                      { value: "morning", label: "朝" },
                      { value: "lunch", label: "昼" },
                      { value: "dinner", label: "夜" },
                    ].map((meal) => (
                      <label
                        key={meal.value}
                        className="flex cursor-pointer items-center gap-2"
                      >
                        <input
                          type="checkbox"
                          checked={dayStates[day].meals.includes(meal.value)}
                          onChange={() => handleMealToggle(day, meal.value)}
                          className="h-4 w-4 rounded border-orange-200 text-orange-500 focus:ring-2 focus:ring-orange-300"
                        />
                        <span className="text-sm font-medium text-zinc-700">
                          {meal.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* 要望入力欄 */}
                <div className="flex flex-col gap-2.5">
                  <label className="text-xs font-medium text-zinc-600">
                    要望（任意）
                  </label>
                  <input
                    ref={(el) => {
                      requestRefs.current[day] = el;
                    }}
                    type="text"
                    placeholder="家族全員で食べる / 作り置き多め / 子ども向け など自由に入力"
                    className="w-full rounded-lg border border-orange-100 bg-white/90 px-4 py-2.5 text-sm shadow-inner outline-none ring-0 placeholder:text-zinc-400 focus:border-orange-300 focus:ring-2 focus:ring-orange-200"
                  />
                </div>

                {/* 食材入力欄 */}
                <div className="flex flex-col gap-2.5">
                  <label className="text-xs font-medium text-zinc-600">
                    最低限盛り込みたい食材（任意）
                  </label>
                  <input
                    ref={(el) => {
                      ingredientsRefs.current[day] = el;
                    }}
                    type="text"
                    placeholder="例：鶏むね肉、トマト、豆腐 など"
                    className="w-full rounded-lg border border-orange-100 bg-white/90 px-4 py-2.5 text-sm shadow-inner outline-none ring-0 placeholder:text-zinc-400 focus:border-orange-300 focus:ring-2 focus:ring-orange-200"
                  />
                </div>

                {/* プリセットボタン */}
                <div className="flex flex-col gap-2.5">
                  <label className="text-xs font-medium text-zinc-600">
                    プリセット
                  </label>
                  <div className="flex flex-wrap gap-2.5">
                    {["肉", "魚", "時短", "塾用"].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handlePresetToggle(day, tag)}
                        className={`rounded-full border px-4 py-1.5 text-xs font-medium transition ${
                          dayStates[day].presets.includes(tag)
                            ? "border-orange-300 bg-orange-200 text-orange-700"
                            : "border-orange-100 bg-orange-50 text-orange-600 hover:border-orange-200 hover:bg-orange-100"
                        } active:bg-orange-200`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* アクションボタン */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-500">
            AIにおまかせ
          </h2>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={isLoading}
            className={`group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-full px-8 py-4 text-base font-semibold text-white shadow-[0_14px_30px_rgba(248,113,113,0.35)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 sm:text-lg ${
              isLoading
                ? "cursor-not-allowed bg-gray-400"
                : "bg-gradient-to-r from-orange-400 to-orange-500 hover:from-orange-500 hover:to-orange-600"
            }`}
          >
            <span className="absolute inset-0 bg-white/10 opacity-0 transition group-hover:opacity-100" />
            <span>{isLoading ? "生成中..." : "献立を生成する"}</span>
          </button>
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
              {error}
            </div>
          )}
          <p className="text-xs text-zinc-500">
            ※ OpenAI APIキーを環境変数に設定してください（OPENAI_API_KEY）
          </p>
        </section>

        {/* 出力エリア（タブ切り替え式） */}
        {result && (
          <section className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-orange-500">
              生成された1週間の献立
            </h2>

            {/* タブ */}
            <div className="flex gap-2 border-b border-orange-100">
              <button
                type="button"
                onClick={() => setActiveTab("menu")}
                className={`px-4 py-2.5 text-sm font-medium transition-colors ${
                  activeTab === "menu"
                    ? "border-b-2 border-orange-500 text-orange-600"
                    : "text-zinc-500 hover:text-zinc-700"
                }`}
              >
                週間献立表
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("shopping")}
                className={`px-4 py-2.5 text-sm font-medium transition-colors ${
                  activeTab === "shopping"
                    ? "border-b-2 border-orange-500 text-orange-600"
                    : "text-zinc-500 hover:text-zinc-700"
                }`}
              >
                買い物リスト
              </button>
            </div>

            {/* タブコンテンツ */}
            {activeTab === "menu" && (
              <div className="space-y-4 rounded-2xl border border-orange-200 bg-orange-50/40 p-6 sm:p-8">
                <div className="space-y-4">
                  {days.map((day) => (
                    <div
                      key={day}
                      className="rounded-xl bg-white/80 p-5 shadow-sm ring-1 ring-orange-100 sm:p-6"
                    >
                      <div className="mb-4 flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-zinc-800">
                          {day}
                        </h3>
                        <button
                          type="button"
                          onClick={() => handleRegenerateDay(day)}
                          disabled={isLoading}
                          className="rounded-lg border border-orange-200 bg-white px-3 py-1.5 text-xs font-medium text-orange-600 transition hover:border-orange-300 hover:bg-orange-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          この曜日を再生成
                        </button>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-3">
                        {(["朝", "昼", "夜"] as const).map((meal) => {
                          const menuText = result.menu[day]?.[meal] || "未設定";
                          return (
                            <div
                              key={meal}
                              className="rounded-lg bg-orange-50/60 p-4 ring-1 ring-orange-100"
                            >
                              <div className="mb-2 text-xs font-medium text-orange-600">
                                {meal}
                              </div>
                              <div className="text-sm text-zinc-700">
                                {menuText}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "shopping" && (
              <div className="space-y-4 rounded-2xl border border-orange-200 bg-orange-50/40 p-6 sm:p-8">
                <div className="grid gap-4 sm:grid-cols-3">
                  {/* 野菜 */}
                  <div className="rounded-xl bg-white/80 p-5 shadow-sm ring-1 ring-orange-100">
                    <h3 className="mb-3 text-base font-semibold text-zinc-800">
                      野菜
                    </h3>
                    <ul className="space-y-2 text-sm text-zinc-700">
                      {result.shoppingList.野菜 && result.shoppingList.野菜.length > 0 ? (
                        result.shoppingList.野菜.map((item, index) => (
                          <li key={index} className="flex items-center gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-green-500"></span>
                            {item}
                          </li>
                        ))
                      ) : (
                        <li className="text-zinc-400">なし</li>
                      )}
                    </ul>
                  </div>

                  {/* 肉・魚 */}
                  <div className="rounded-xl bg-white/80 p-5 shadow-sm ring-1 ring-orange-100">
                    <h3 className="mb-3 text-base font-semibold text-zinc-800">
                      肉・魚
                    </h3>
                    <ul className="space-y-2 text-sm text-zinc-700">
                      {result.shoppingList["肉・魚"] &&
                      result.shoppingList["肉・魚"].length > 0 ? (
                        result.shoppingList["肉・魚"].map((item, index) => (
                          <li key={index} className="flex items-center gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-red-500"></span>
                            {item}
                          </li>
                        ))
                      ) : (
                        <li className="text-zinc-400">なし</li>
                      )}
                    </ul>
                  </div>

                  {/* その他 */}
                  <div className="rounded-xl bg-white/80 p-5 shadow-sm ring-1 ring-orange-100">
                    <h3 className="mb-3 text-base font-semibold text-zinc-800">
                      その他
                    </h3>
                    <ul className="space-y-2 text-sm text-zinc-700">
                      {result.shoppingList.その他 &&
                      result.shoppingList.その他.length > 0 ? (
                        result.shoppingList.その他.map((item, index) => (
                          <li key={index} className="flex items-center gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-blue-500"></span>
                            {item}
                          </li>
                        ))
                      ) : (
                        <li className="text-zinc-400">なし</li>
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
