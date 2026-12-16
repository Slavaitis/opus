
const OPUS = {
    // Номера вопросов для каждой шкалы
    scales: {
        1:  [1, 15, 29, 43, 57],
        2:  [2, 16, 30, 44, 58],
        3:  [3, 17, 31, 45, 59],
        4:  [4, 18, 32, 46, 60],
        5:  [5, 19, 33, 47, 61],
        6:  [6, 20, 34, 48, 62],
        7:  [7, 21, 35, 49, 63],
        8:  [8, 22, 36, 50, 64],
        9:  [9, 23, 37, 51, 65],
        10: [10, 24, 38, 52, 66],
        11: [11, 25, 39, 53, 67],
        12: [12, 26, 40, 54, 68]
    },

    // Шкала искренности
    sincerity: [13, 14, 27, 28, 41, 42, 55, 56, 69, 70],

    // Обратное начисление баллов
    reverseQuestions: Array.from(
        { length: 14 },
        (_, i) => i + 57
    ),

    // Нормативы: [минимальный балл, максимальный балл]
    norms: {
        0: [
            [60,128], [129,139], [140,151],
            [152,163], [164,175], [176,186],
            [187,198], [199,210], [211,240]
        ],
        1: [
            [5,9], [10,10], [11,12], [13,13],
            [14,14], [15,15], [16,16], [17,18], [19,20]
        ],
        2: [
            [5,10], [11,12], [13,13], [14,14],
            [15,16], [17,17], [18,18], [19,19], [20,20]
        ],
        3: [
            [5,8], [9,9], [10,10], [11,11],
            [12,13], [14,14], [15,15], [16,16], [17,20]
        ],
        4: [
            [5,9], [10,10], [11,12], [13,13],
            [14,15], [16,16], [17,18], [19,19], [20,20]
        ],
        5: [
            [5,9], [10,11], [12,12], [13,14],
            [15,15], [16,17], [18,18], [19,20], [20,20]
        ],
        6: [
            [5,8], [9,10], [11,11], [12,13],
            [14,14], [15,16], [17,17], [18,19], [20,20]
        ],
        7: [
            [5,7], [8,9], [10,11], [12,13],
            [14,15], [16,17], [18,19], [20,20], [19,20]
        ],
        8: [
            [5,6], [7,8], [9,9], [10,11],
            [12,13], [14,15], [16,17], [18,18], [18,20]
        ],
        9: [
            [5,8], [9,10], [11,11], [12,12],
            [13,14], [15,15], [16,16], [17,17], [18,20]
        ],
        10: [
            [5,10], [11,11], [12,13], [14,14],
            [15,16], [17,17], [18,18], [19,20], [20,20]
        ],
        11: [
            [5,8], [9,9], [10,11], [12,12],
            [13,13], [14,15], [16,16], [17,17], [18,20]
        ],
        12: [
            [5,10], [11,12], [13,13], [14,14],
            [15,16], [17,17], [18,18], [19,19], [20,20]
        ],
        L: [
            [10,13], [14,16], [17,19], [20,21],
            [22,24], [25,27], [28,29], [30,32], [33,40]
        ]
    },

    // Обратное преобразование одного ответа
    reverse(value) {
        return 5 - value;
    },

    // Получение обработанного ответа
    getAnswer(answers, question) {
        const value = answers[question - 1];

        if (!Number.isInteger(value) || value < 1 || value > 4) {
            throw new Error(`Некорректный ответ на вопрос ${question}`);
        }

        const originalValue = 5 - value;

        return this.reverseQuestions.includes(question)
            ? 5 - originalValue
            : originalValue;
    },

    // Сумма ответов по заданным вопросам
    getRawScore(answers, questions) {
        return questions.reduce(
            (sum, question) =>
                sum + this.getAnswer(answers, question),
            0
        );
    },

    // Перевод сырого балла в станайн
    getStanine(score, scale) {
        const ranges = this.norms[scale];

        if (!ranges) {
            throw new Error(`Неизвестная шкала: ${scale}`);
        }

        const index = ranges.findIndex(
            ([min, max]) => score >= min && score <= max
        );

        return index === -1 ? null : index + 1;
    },

    // Определение уровня стрессоустойчивости
    getLevel(stanine) {
        if (stanine === null) return "Не определен";
        if (stanine <= 3) return "Низкий";
        if (stanine <= 6) return "Средний";
        return "Высокий";
    },

    // Основной метод расчета
    calculate(answers) {
        if (!Array.isArray(answers) || answers.length !== 70) {
            throw new Error("Необходимо передать ровно 70 ответов");
        }

        // Проверяем все ответы
        answers.forEach((value, index) => {
            if (!Number.isInteger(value) || value < 1 || value > 4) {
                throw new Error(
                    `Некорректный ответ на вопрос ${index + 1}`
                );
            }
        });

        // Расчет 12 основных шкал
        const scales = {};

        for (const [id, questions] of Object.entries(this.scales)) {
            const raw = this.getRawScore(answers, questions);
            const stanine = this.getStanine(raw, Number(id));

            scales[id] = {
                raw,
                stanine,
                level: this.getLevel(stanine)
            };
        }

        // Общая сумма (без шкалы L)
        const total = Object.values(scales)
            .reduce((sum, scale) => sum + scale.raw, 0);

        const totalStanine = this.getStanine(total, 0);

        // Шкала искренности
        const sincerityRaw = this.getRawScore(
            answers,
            this.sincerity
        );

        const sincerityStanine = this.getStanine(
            sincerityRaw,
            "L"
        );

        return {
            scales,
            total: {
                raw: total,
                stanine: totalStanine,
                level: this.getLevel(totalStanine)
            },
            sincerity: {
                raw: sincerityRaw,
                stanine: sincerityStanine
            }
        };
    }
};

// Доступ из браузера и из Node
if (typeof window !== "undefined") {
    window.OPUS = OPUS;
}

if (typeof module !== "undefined" && module.exports) {
    module.exports = OPUS;
}