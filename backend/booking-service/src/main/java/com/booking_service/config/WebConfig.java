
package com.booking_service.config;

import java.nio.file.Path;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Value("${app.upload.proof-dir}")
    private String proofUploadDir;

    @Override
    public void addResourceHandlers(
            ResourceHandlerRegistry registry) {

        String location = Path.of(proofUploadDir)
                .toAbsolutePath()
                .normalize()
                .toUri()
                .toString();

        if (!location.endsWith("/")) {
            location += "/";
        }

        registry.addResourceHandler(
                "/uploads/booking-proofs/**")
                .addResourceLocations(location);
    }
}
