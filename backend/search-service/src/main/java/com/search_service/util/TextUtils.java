package com.search_service.util;

import java.text.Normalizer;
import java.util.regex.Pattern;

public final class TextUtils {

    private static final Pattern DIACRITICS =
            Pattern.compile("\\p{InCombiningDiacriticalMarks}+");

    private TextUtils() {
    }

    public static String normalize(String text) {

        if (text == null) {
            return "";
        }

        String normalized = Normalizer.normalize(
                text,
                Normalizer.Form.NFD
        );

        normalized = DIACRITICS
                .matcher(normalized)
                .replaceAll("");

        normalized = normalized
                .replace("đ", "d")
                .replace("Đ", "D");

        return normalized
                .toLowerCase()
                .trim();
    }
}