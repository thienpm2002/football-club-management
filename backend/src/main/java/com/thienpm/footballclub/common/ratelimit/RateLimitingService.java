package com.thienpm.footballclub.common.ratelimit;

import io.github.bucket4j.Bucket;
import io.github.bucket4j.BucketConfiguration;
import io.github.bucket4j.distributed.proxy.ProxyManager;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class RateLimitingService {

    private final ProxyManager<String> proxyManager;

    public boolean allowRequest(String key, RateLimitPolicy policy) {
        BucketConfiguration configuration = BucketConfiguration.builder()
                .addLimit(limit -> limit
                        .capacity(policy.capacity())
                        .refillGreedy(
                                policy.refillTokens(),
                                policy.refillDuration()
                        )
                )
                .build();

        Bucket bucket = proxyManager.getProxy(key, () -> configuration);

        return bucket.tryConsume(1);
    }
}

