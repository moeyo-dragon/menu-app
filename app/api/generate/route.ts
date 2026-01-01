import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface GenerateRequest {
  familySize?: number;
  allergies?: string;
  days: {
    [key: string]: {
      meals: string[]; // ["morning", "lunch", "dinner"]
      request?: string;
      ingredients?: string;
      presets?: string[];
    };
  };
}

export async function POST(request: NextRequest) {
  try {
    const body: GenerateRequest = await request.json();

    // プロンプトの構築
    let systemPrompt = `あなたはプロの栄養士です。家庭的で作りやすい献立を提案してください。
以下の条件を考慮して、1週間分の献立を提案してください。`;

    let userPrompt = "以下の条件で1週間分の献立を作成してください。\n\n";

    // 基本設定の追加
    if (body.familySize) {
      userPrompt += `【家族の人数】${body.familySize}人\n`;
    }
    if (body.allergies) {
      userPrompt += `【苦手な食材・アレルギー】${body.allergies}\n`;
      systemPrompt += `以下の食材は絶対に使用しないでください: ${body.allergies}\n`;
    }

    userPrompt += "\n【各曜日の要望】\n";
    const days = ["月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日", "日曜日"];

    days.forEach((day) => {
      const dayData = body.days[day];
      if (dayData) {
        userPrompt += `\n${day}:\n`;
        const mealLabels: { [key: string]: string } = {
          morning: "朝",
          lunch: "昼",
          dinner: "夜",
        };
        const selectedMeals = dayData.meals
          .map((m) => mealLabels[m])
          .join("・");
        userPrompt += `  時間帯: ${selectedMeals}\n`;
        if (dayData.request) {
          userPrompt += `  要望: ${dayData.request}\n`;
        }
        if (dayData.ingredients) {
          userPrompt += `  使用したい食材: ${dayData.ingredients}\n`;
        }
        if (dayData.presets && dayData.presets.length > 0) {
          userPrompt += `  プリセット: ${dayData.presets.join("、")}\n`;
        }
      }
    });

    userPrompt += `\n\n上記の条件に基づいて、以下のJSON形式で返答してください。各メニューは具体的な料理名を記載してください（例：「ごはん、味噌汁、焼き魚」「パスタ、サラダ」など）。買い物リストは、野菜・肉・魚・その他のカテゴリに分類してください。

{
  "menu": {
    "月曜日": { "朝": "メニュー名", "昼": "メニュー名", "夜": "メニュー名" },
    "火曜日": { "朝": "メニュー名", "昼": "メニュー名", "夜": "メニュー名" },
    "水曜日": { "朝": "メニュー名", "昼": "メニュー名", "夜": "メニュー名" },
    "木曜日": { "朝": "メニュー名", "昼": "メニュー名", "夜": "メニュー名" },
    "金曜日": { "朝": "メニュー名", "昼": "メニュー名", "夜": "メニュー名" },
    "土曜日": { "朝": "メニュー名", "昼": "メニュー名", "夜": "メニュー名" },
    "日曜日": { "朝": "メニュー名", "昼": "メニュー名", "夜": "メニュー名" }
  },
  "shoppingList": {
    "野菜": ["食材1", "食材2", ...],
    "肉・魚": ["食材1", "食材2", ...],
    "その他": ["食材1", "食材2", ...]
  }
}`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new Error("AIからの応答がありません");
    }

    const result = JSON.parse(content);

    // レスポンスの検証
    if (!result.menu || !result.shoppingList) {
      throw new Error("AIの応答形式が正しくありません");
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error generating menu:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "献立の生成に失敗しました" },
      { status: 500 }
    );
  }
}

