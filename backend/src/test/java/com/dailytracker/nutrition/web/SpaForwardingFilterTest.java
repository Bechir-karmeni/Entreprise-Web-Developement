package com.dailytracker.nutrition.web;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.assertj.core.api.Assertions.assertThat;

class SpaForwardingFilterTest {

    private static boolean page(String method, String path) {
        return SpaForwardingFilter.isPageRequest(new MockHttpServletRequest(method, path));
    }

    @Test
    void reactRoutesAreAnsweredWithTheWebsite() {
        assertThat(page("GET", "/dashboard")).isTrue();
        assertThat(page("GET", "/recipes/a0000000-0000-0000-0000-000000000001")).isTrue();
        assertThat(page("GET", "/verify-email")).isTrue();
    }

    @Test
    void apiCallsFilesAndOtherMethodsAreLeftAlone() {
        assertThat(page("GET", "/api/users/me")).isFalse();
        assertThat(page("GET", "/assets/index-abc.js")).isFalse();
        assertThat(page("GET", "/logo.svg")).isFalse();
        assertThat(page("GET", "/")).isFalse();
        assertThat(page("POST", "/dashboard")).isFalse();
    }
}
