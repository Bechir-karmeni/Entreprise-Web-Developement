package com.dailytracker.nutrition.web;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * When the website is bundled into this server (hosting), page addresses such as /dashboard or /recipes/123 are
 * React routes, not files. This filter answers them with index.html so a reload or a shared link works.
 * API calls and real files (anything with a dot in the last part, such as /assets/index.js) are left alone.
 * In local development the website runs on Vite and there is no index.html here, so the filter does nothing.
 */
@Component
public class SpaForwardingFilter extends OncePerRequestFilter {

    private final boolean bundled = new ClassPathResource("static/index.html").exists();

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (bundled && isPageRequest(request)) {
            request.getRequestDispatcher("/index.html").forward(request, response);
            return;
        }
        chain.doFilter(request, response);
    }

    static boolean isPageRequest(HttpServletRequest request) {
        if (!"GET".equals(request.getMethod())) {
            return false;
        }
        String path = request.getRequestURI().substring(request.getContextPath().length());
        if (path.equals("/") || path.equals("/index.html")) {
            return false;
        }
        if (path.startsWith("/api/") || path.equals("/api")) {
            return false;
        }
        String last = path.substring(path.lastIndexOf('/') + 1);
        return !last.contains(".");
    }
}
