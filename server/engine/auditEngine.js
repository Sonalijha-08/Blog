/**
 * StackAudit Engine
 * Analyzes AI tool spending and generates savings recommendations.
 */

// Maps use cases to relevant tool categories
const useCaseCategoryMap = {
  'Content Creation': ['LLM Chat', 'Content Writing', 'Image Generation', 'Video Generation'],
  'Software Development': ['Code Assistant', 'LLM Chat'],
  'Research & Analysis': ['LLM Chat', 'Research'],
  'Customer Support': ['LLM Chat', 'Writing Assistant'],
  'Marketing': ['Content Writing', 'Image Generation', 'LLM Chat', 'Writing Assistant'],
  'Design & Creative': ['Image Generation', 'Video Generation', 'Design'],
  'General Productivity': ['Productivity', 'LLM Chat', 'Writing Assistant', 'Meeting Assistant']
};

/**
 * Finds the cheapest plan from a tool that satisfies the use case
 */
function findCheapestAdequatePlan(toolData, teamSize, useCase) {
  if (!toolData || !toolData.plans) return null;

  const sorted = [...toolData.plans]
    .filter(p => p.pricePerSeat > 0) // exclude free if they want paid features
    .sort((a, b) => a.pricePerSeat - b.pricePerSeat);

  // Find cheapest plan that fits team size
  for (const plan of sorted) {
    if (!plan.maxTeamSize || plan.maxTeamSize >= teamSize) {
      return plan;
    }
  }
  return sorted[0] || null;
}

/**
 * Detect duplicate/overlapping tools in the same category
 */
function findOverlaps(userTools, allToolsData) {
  const categoryGroups = {};

  for (const ut of userTools) {
    const toolData = allToolsData.find(t => t.name === ut.toolName);
    if (toolData) {
      if (!categoryGroups[toolData.category]) {
        categoryGroups[toolData.category] = [];
      }
      categoryGroups[toolData.category].push({ ...ut, toolData });
    }
  }

  const overlaps = {};
  for (const [category, tools] of Object.entries(categoryGroups)) {
    if (tools.length > 1) {
      overlaps[category] = tools;
    }
  }
  return overlaps;
}

/**
 * Main audit function
 * @param {Object} input - { tools: [{toolName, plan, monthlyCost, seats}], teamSize, primaryUseCase }
 * @param {Array} allToolsData - All AI tools from database
 * @returns {Object} - Audit results with recommendations
 */
function runAudit(input, allToolsData) {
  const { tools: userTools, teamSize, primaryUseCase } = input;
  const recommendations = [];
  const insights = [];
  let totalCurrentSpend = 0;
  let totalOptimizedSpend = 0;

  // Step 1: Detect overlapping tools
  const overlaps = findOverlaps(userTools, allToolsData);

  for (const [category, overlappingTools] of Object.entries(overlaps)) {
    if (overlappingTools.length > 1) {
      insights.push(
        `You're paying for ${overlappingTools.length} tools in the "${category}" category: ${overlappingTools.map(t => t.toolName).join(', ')}. Consider consolidating.`
      );
    }
  }

  // Step 2: Analyze each tool
  for (const userTool of userTools) {
    const { toolName, plan: currentPlan, monthlyCost, seats } = userTool;
    const toolData = allToolsData.find(t => t.name === toolName);
    totalCurrentSpend += monthlyCost;

    // If tool not found in our database, just mark as KEEP
    if (!toolData) {
      recommendations.push({
        toolName,
        currentPlan,
        currentCost: monthlyCost,
        recommendation: 'KEEP',
        suggestedTool: toolName,
        suggestedPlan: currentPlan,
        suggestedCost: monthlyCost,
        savings: 0,
        reason: 'Tool not in our database — no recommendation available.'
      });
      totalOptimizedSpend += monthlyCost;
      continue;
    }

    const currentPlanData = toolData.plans.find(p => p.name === currentPlan);
    const perSeatCost = currentPlanData ? currentPlanData.pricePerSeat : monthlyCost / (seats || 1);

    // Check 1: Is the plan overkill for team size?
    if (currentPlanData && currentPlanData.maxTeamSize && currentPlanData.maxTeamSize < teamSize) {
      // Plan is for solo use but team is bigger - skip this check
    }

    // Check 2: Is there a cheaper plan from the same tool that works?
    const cheaperPlans = toolData.plans.filter(p =>
      p.pricePerSeat < perSeatCost && p.pricePerSeat > 0
    ).sort((a, b) => b.pricePerSeat - a.pricePerSeat); // highest cheaper plan first

    // Check 3: Is this tool in the overlap group? Should they consolidate?
    const isInOverlap = overlaps[toolData.category] && overlaps[toolData.category].length > 1;

    // Check 4: Is the user paying for enterprise when they have a small team?
    const isEnterprisePlan = currentPlan.toLowerCase().includes('enterprise') ||
                              currentPlan.toLowerCase().includes('business') ||
                              currentPlan.toLowerCase().includes('mega');
    const isSmallTeam = teamSize <= 5;

    // Check 5: Is there a free alternative that covers their use case?
    const relevantCategories = useCaseCategoryMap[primaryUseCase] || [];
    const isRelevantCategory = relevantCategories.includes(toolData.category);

    // Decision logic
    let rec = null;

    // Case A: Consolidate overlapping tools (recommend removing the more expensive one)
    if (isInOverlap) {
      const overlappingGroup = overlaps[toolData.category];
      const cheapest = overlappingGroup.reduce((a, b) => a.monthlyCost < b.monthlyCost ? a : b);

      if (userTool.toolName !== cheapest.toolName) {
        rec = {
          toolName,
          currentPlan,
          currentCost: monthlyCost,
          recommendation: 'CONSOLIDATE',
          suggestedTool: cheapest.toolName,
          suggestedPlan: cheapest.plan,
          suggestedCost: 0,
          savings: monthlyCost,
          reason: `You're already paying for ${cheapest.toolName} (${cheapest.plan}) which covers similar needs. Consider dropping ${toolName} to eliminate overlap.`
        };
        totalOptimizedSpend += 0;
      }
    }

    // Case B: Enterprise/Business plan on small team → downgrade
    if (!rec && isEnterprisePlan && isSmallTeam && cheaperPlans.length > 0) {
      const suggestedPlan = cheaperPlans[0];
      const newCost = suggestedPlan.pricePerSeat * (seats || teamSize);
      rec = {
        toolName,
        currentPlan,
        currentCost: monthlyCost,
        recommendation: 'DOWNGRADE',
        suggestedTool: toolName,
        suggestedPlan: suggestedPlan.name,
        suggestedCost: newCost,
        savings: monthlyCost - newCost,
        reason: `Your team of ${teamSize} doesn't need the ${currentPlan} plan. The ${suggestedPlan.name} plan covers your needs at a lower cost.`
      };
      totalOptimizedSpend += newCost;
    }

    // Case C: High-tier solo plan → downgrade
    if (!rec && perSeatCost >= 100 && seats <= 1 && cheaperPlans.length > 0) {
      const suggestedPlan = cheaperPlans[0];
      const newCost = suggestedPlan.pricePerSeat;
      rec = {
        toolName,
        currentPlan,
        currentCost: monthlyCost,
        recommendation: 'DOWNGRADE',
        suggestedTool: toolName,
        suggestedPlan: suggestedPlan.name,
        suggestedCost: newCost,
        savings: monthlyCost - newCost,
        reason: `The ${currentPlan} plan at $${perSeatCost}/mo is likely overkill. The ${suggestedPlan.name} plan at $${suggestedPlan.pricePerSeat}/mo provides strong value for most use cases.`
      };
      totalOptimizedSpend += newCost;
    }

    // Case D: Not relevant to primary use case → suggest alternative or cheaper option
    if (!rec && !isRelevantCategory && monthlyCost > 20) {
      // Check if there's a cheaper alternative
      const alternative = allToolsData.find(t =>
        toolData.alternatives.includes(t.name) &&
        t.plans.some(p => p.pricePerSeat < perSeatCost && p.pricePerSeat > 0)
      );

      if (alternative) {
        const altPlan = alternative.plans
          .filter(p => p.pricePerSeat > 0)
          .sort((a, b) => a.pricePerSeat - b.pricePerSeat)[0];
        const newCost = altPlan.pricePerSeat * (seats || 1);
        rec = {
          toolName,
          currentPlan,
          currentCost: monthlyCost,
          recommendation: 'SWITCH',
          suggestedTool: alternative.name,
          suggestedPlan: altPlan.name,
          suggestedCost: newCost,
          savings: monthlyCost - newCost,
          reason: `${toolName} isn't core to your "${primaryUseCase}" workflow. ${alternative.name} (${altPlan.name}) offers similar capabilities at a lower price point.`
        };
        totalOptimizedSpend += newCost;
      }
    }

    // Case E: Check if there's a meaningful downgrade option we haven't tried
    if (!rec && cheaperPlans.length > 0 && monthlyCost > 30) {
      const suggestedPlan = cheaperPlans[0];
      const newCost = suggestedPlan.pricePerSeat * (seats || 1);
      if (monthlyCost - newCost >= 10) {
        rec = {
          toolName,
          currentPlan,
          currentCost: monthlyCost,
          recommendation: 'DOWNGRADE',
          suggestedTool: toolName,
          suggestedPlan: suggestedPlan.name,
          suggestedCost: newCost,
          savings: monthlyCost - newCost,
          reason: `You can save $${monthlyCost - newCost}/mo by switching to the ${suggestedPlan.name} plan without losing critical features.`
        };
        totalOptimizedSpend += newCost;
      }
    }

    // Case F: Tool looks good — KEEP
    if (!rec) {
      rec = {
        toolName,
        currentPlan,
        currentCost: monthlyCost,
        recommendation: 'KEEP',
        suggestedTool: toolName,
        suggestedPlan: currentPlan,
        suggestedCost: monthlyCost,
        savings: 0,
        reason: `${toolName} ${currentPlan} looks well-matched for your team size and use case. Good pick! ✅`
      };
      totalOptimizedSpend += monthlyCost;
    }

    recommendations.push(rec);
  }

  // Generate additional insights
  const monthlySavings = totalCurrentSpend - totalOptimizedSpend;
  const annualSavings = monthlySavings * 12;
  const savingsPercentage = totalCurrentSpend > 0
    ? Math.round((monthlySavings / totalCurrentSpend) * 100)
    : 0;

  if (savingsPercentage > 40) {
    insights.push(`🚨 You could cut your AI spend by ${savingsPercentage}%. That's significant — your stack needs a serious overhaul.`);
  } else if (savingsPercentage > 20) {
    insights.push(`⚡ There's room to optimize — ${savingsPercentage}% savings is on the table with a few smart changes.`);
  } else if (savingsPercentage > 0) {
    insights.push(`✅ Your stack is fairly well-optimized, but we found some room to trim ${savingsPercentage}%.`);
  } else {
    insights.push(`🏆 Impressive — your AI stack is already well-optimized. No obvious waste detected.`);
  }

  if (teamSize > 10 && userTools.length < 3) {
    insights.push(`💡 For a team of ${teamSize}, you might benefit from dedicated AI tools for collaboration and productivity.`);
  }

  if (totalCurrentSpend > 500) {
    insights.push(`💰 At $${totalCurrentSpend}/mo, you're spending $${totalCurrentSpend * 12}/yr on AI. Even small optimizations add up fast.`);
  }

  return {
    totalCurrentSpend,
    totalOptimizedSpend,
    monthlySavings,
    annualSavings,
    savingsPercentage,
    recommendations,
    insights
  };
}

module.exports = { runAudit };
